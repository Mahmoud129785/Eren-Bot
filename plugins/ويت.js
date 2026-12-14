// ═══════════════════════════════════════════════════════════
//  plugins/ويت.js — سكراب ويت انمي (witanime) — HTML scraping فقط
//  بحث → حلقات → سيرفرات وجودات → فحص حي → تحميل وإرسال
//  مفيش أي API خارجي: كل حاجة من صفحات الموقع نفسه.
// ═══════════════════════════════════════════════════════════

import { deco, styled } from '../core/deco.js'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import https from 'https'
import http from 'http'
import { spawn, execFile } from 'child_process'
import { createRequire } from 'module'
import { Readable } from 'stream'
import { CHANNEL_LINK } from '../core/channel.js'



// ────────────────────────────────────────────────────────────
//  1) الإعدادات والثوابت
// ────────────────────────────────────────────────────────────

const SITE = 'https://witanime.onl'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const VK_UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const TIMEOUT = 30000
const DIV = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const MADE = '> *⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲꭇ╷*'
const L = (t) => `*⌗╏${t}*`
const frame = (...lines) => `${DIV}\n${lines.filter(Boolean).join('\n')}\n${DIV}\n${MADE}\n${DIV}`
const TTL = 20 * 60 * 1000
const MAX_ROWS = 10
const MAX_MB = 1900
const TMP = path.join(os.tmpdir(), 'kaneki-witanime-' + (typeof process.getuid === 'function' ? process.getuid() : 'u'))
const INDEX_FILE = path.join(os.tmpdir(), 'kaneki-witanime-index.json')
const INDEX_TTL = 24 * 60 * 60 * 1000
let indexBuilding = null
const SESSIONS = new Map()
const setSession = (jid, data) => SESSIONS.set(jid, { ...data, exp: Date.now() + TTL })
const getSession = (jid) => {
  const s = SESSIONS.get(jid)
  if (!s || Date.now() > s.exp) { SESSIONS.delete(jid); return null }
  return s
}
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim()
const short = (t, n = 60) => (clean(t).length > n ? clean(t).slice(0, n - 1) + '…' : clean(t))
const unesc = (t) => String(t || '')
  .replace(/&#0?38;|&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
const cleanTitle = (t) => clean(t)
  .replace(/مترجم(ة|ه)?\s*اون\s*لاين/g, '')
  .replace(/مترجم(ة|ه)?\s*اونلاين/g, '')
  .replace(/\s*اون\s*لاين\s*/g, ' ')
  .replace(/^جميع\s+حلقات\s+/, '')
  .replace(/^انمي\s*/, '')
  .replace(/\s+/g, ' ')
  .trim()
const CHANNELS = [
  { id: '120363432138383020@newsletter', name: 'Johan Dev', url: 'https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C' },
  { id: '120363429822131088@newsletter', name: 'Kaneki Bot', url: CHANNEL_LINK }
]
const followed = new WeakSet()
const MEGA_API = 'https://g.api.mega.co.nz/cs?id=1'
const MEGA_CHUNK = 16 * 1024 * 1024
const MIN_KBPS = [[1080, 2200], [720, 1000], [480, 450], [360, 250]]
const BLOCKED_HOST = /mp4upload|share4max|videa|(^|\.)ok\.ru|voe\.sx|dsvplay|uptostream|file-upload|vadbam|doodstream|upbam|uupbom|upbaam|updown|do7go|rubyvidhub|sendvid|vidmoly|4shared/i
const isVkServer = (s) => /vkvideo|(^|\.)vk\.(com|ru)$/.test(s.host || '') || /vk(video)?\.(com|ru)/.test(s.url || '')
const isMegaServer = (s) => /mega\.(nz|co\.nz)/.test(s.url || '')
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('الفحــص أخــد وقــت أكبــر مــن اللازم')), ms))])
const ALIASES = {
  'solo leveling': ['ore dake level up na ken'],
  'attack on titan': ['shingeki no kyojin'],
  'demon slayer': ['kimetsu no yaiba'],
  'my hero academia': ['Boku no Hero Academia'],
  'frieren': ['sousou no frieren'],
  'apothecary diaries': ['kusuriya no hitorigoto'],
  'that time i got reincarnated as a slime': ['tensei shitara slime datta ken'],
  'hunter x hunter': ['hunter x hunter'],
  'fullmetal alchemist': ['fullmetal alchemist'],
  'one punch man': ['one punch man'],
  'tokyo ghoul': ['tokyo ghoul'],
  'steins gate': ['steins gate'],
  'code geass': ['code geass'],
  'dragon ball': ['dragon ball'],
  'kaiju no 8': ['kaijuu 8 gou'],
  're zero': ['re zero kara hajimeru'],
  'mushoku tensei': ['mushoku tensei'],
  'kaguya sama': ['kaguya sama'],
  'dr stone': ['dr stone'],
  'fire force': ['enen no shouboutai'],
  'the promised neverland': ['yakusoku no neverland'],
  'mob psycho': ['mob psycho 100'],
  'parasyte': ['kiseijuu'],
  'erased': ['boku dake ga inai machi'],
  'your name': ['kimi no na wa'],
  'a silent voice': ['koe no katachi'],
  'suzume': ['suzume no tojimari'],
  'weathering with you': ['tenki no ko'],
  'seven deadly sins': ['nanatsu no taizai'],
  'the seven deadly sins': ['nanatsu no taizai'],
  'sword art online': ['sword art online'],
  'spy x family': ['spy x family'],
  'one piece': ['one piece'],
  'naruto': ['naruto'],
  'bleach': ['bleach'],
  'black clover': ['black clover'],
  'blue lock': ['blue lock'],
  'haikyuu': ['haikyuu'],
  'vinland saga': ['vinland saga'],
  'sakamoto days': ['sakamoto days'],
  'dandadan': ['dandadan'],
  'oshi no ko': ['oshi no ko'],
  'overlord': ['overlord'],
  'horimiya': ['horimiya'],
  'death note': ['death note'],
  'jujutsu kaisen': ['jujutsu kaisen'],
  'chainsaw man': ['chainsaw man'],
  'solo levelling': ['ore dake level up na ken'],
  'هجوم العملاق': ['shingeki no kyojin'],
  'قاتل الشياطين': ['kimetsu no yaiba'],
  'سولو ليفلينج': ['ore dake level up na ken'],
  'سولو ليفيلينج': ['ore dake level up na ken'],
  'ون بيس': ['one piece'],
  'ون بيسو': ['one piece'],
  'ناروتو': ['naruto'],
  'بليتش': ['bleach'],
  'ديث نوت': ['death note'],
  'مذكرة الموت': ['death note'],
  'جوجوتسو كايسن': ['jujutsu kaisen'],
  'جوجيتسو كايسن': ['jujutsu kaisen'],
  'ماي هيرو اكاديميا': ['Boku no Hero Academia'],
  'اكاديمية بطلي': ['Boku no Hero Academia'],
  'بلاك كلوفر': ['black clover'],
  'هانتر هانتر': ['hunter x hunter'],
  'كود جياس': ['code geass'],
  'ستاينز جيت': ['steins gate'],
  'طوكيو غول': ['tokyo ghoul'],
  'دراغون بول': ['dragon ball'],
  'فاير فورس': ['enen no shouboutai'],
  'الوصايا السبع المميتة': ['nanatsu no taizai'],
  'سباي فاميلي': ['spy x family'],
  'عائلة الجواسيس': ['spy x family'],
  'بلو لوك': ['blue lock'],
  'هايكيو': ['haikyuu'],
  'فينلاند ساغا': ['vinland saga'],
  'فيريرين': ['sousou no frieren'],
  'فرييرين': ['sousou no frieren'],
  'داندادان': ['dandadan'],
  'ساكاموتو دايز': ['sakamoto days'],
  'اوشي نو كو': ['oshi no ko'],
  'مذكرات العطار': ['kusuriya no hitorigoto'],
  'اوفرلورد': ['overlord'],
  'مشوكو تينسي': ['mushoku tensei']
}
const BOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'



// ────────────────────────────────────────────────────────────
//  2) أدوات مساعدة: HTTP وملفات ونصوص
// ────────────────────────────────────────────────────────────

async function fetchText(url, referer, timeout = TIMEOUT, ua = UA) {
  const headers = { 'user-agent': ua, accept: 'text/html,application/xhtml+xml,*/*' }
  if (referer) headers.referer = referer
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) })
  return { status: res.status, text: await res.text() }
}
function curlText(url, referer, ua = UA, timeout = 25) {
  return new Promise((resolve, reject) => {
    const args = ['-s', '-L', '--max-time', String(timeout), '-A', ua, '--compressed']
    if (referer) args.push('-e', referer)
    execFile('curl', args.concat([url]), { maxBuffer: 24 * 1024 * 1024, timeout: (timeout + 5) * 1000 }, (err, stdout) => {
      if (err) return reject(new Error('curl: ' + err.message))
      resolve(String(stdout || ''))
    })
  })
}
function ensureTmp() { try { fs.mkdirSync(TMP, { recursive: true, mode: 0o700 }) } catch { /* موجود */ } }
function sweepTmp() {
  try {
    ensureTmp()
    const now = Date.now()
    for (const f of fs.readdirSync(TMP)) {
      const p = path.join(TMP, f)
      try { if (now - fs.statSync(p).mtimeMs > 2 * 60 * 60 * 1000) fs.unlinkSync(p) } catch { /* مش مشكلة */ }
    }
  } catch { /* مش مشكلة */ }
}
function feasibleHeight(durationSec, capMB) {
  const kbps = (capMB * 1024 * 1024 * 8) / Math.max(durationSec, 60) / 1000
  for (const [h, need] of MIN_KBPS) if (kbps >= need) return h
  return 360
}



// ────────────────────────────────────────────────────────────
//  3) السحب من الموقع: بحث، حلقات، سيرفرات
// ────────────────────────────────────────────────────────────

function normQ(v) {
  return String(v || '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
    .trim()
}
async function buildIndex() {
  const slugs = new Set()
  const maps = []
  try {
    const idx = await fetchText(`${SITE}/sitemap_index.xml`, SITE + '/', 20000)
    for (const m of String(idx.text).matchAll(/<loc>([^<]*episode-sitemap\d+\.xml)<\/loc>/g)) maps.push(m[1])
  } catch { /* نجرب الخريطة الواحدة */ }
  if (!maps.length) maps.push(`${SITE}/episode-sitemap1.xml`)
  const grab = async (url) => {
    try {
      const r = await fetchText(url, SITE + '/', 25000)
      if (r.status !== 200) return
      for (const m of String(r.text).matchAll(/<loc>([^<]*\/episode\/[^<]*)<\/loc>/g)) {
        const m2 = /\/episode\/(.+?)-(?:%d8%a7%d9%84%d8%ad%d9%84%d9%82%d8%a9|الحلقة)/i.exec(m[1])
        const slug = m2 ? m2[1] : null
        if (slug && slug.length > 1) slugs.add(slug)
      }
    } catch { /* خريطة بايظة */ }
  }
  const batch = 8
  for (let i = 0; i < maps.length; i += batch) {
    await Promise.all(maps.slice(i, i + batch).map(grab))
  }
  const items = [...slugs].map((slug) => ({ slug, title: slug.replace(/-/g, ' ') }))
  const data = { builtAt: Date.now(), items }
  try { fs.writeFileSync(INDEX_FILE, JSON.stringify(data)) } catch { /* ignore */ }
  return data
}
async function enrichTitles(list) {
  await Promise.all(list.map(async (it) => {
    try {
      const r = await fetchText(it.url, SITE + '/', 8000)
      const m = /<title>([^<]*)<\/title>/.exec(String(r.text))
      if (m) {
        const t = clean(unesc(m[1])).replace(/\s*-\s*WitAnime\s*$/i, '').trim()
        if (t) it.title = t
      }
    } catch { /* سيب الاسم من السلاج */ }
  }))
  return list
}
async function getIndex() {
  try {
    const st = fs.statSync(INDEX_FILE)
    const data = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))
    if (data && Array.isArray(data.items) && data.items.length && Date.now() - st.mtimeMs < INDEX_TTL) return data
  } catch { /* مفيش فهرس */ }
  if (!indexBuilding) indexBuilding = buildIndex().finally(() => { indexBuilding = null })
  return indexBuilding
}
function expandQuery(q) {
  const nq = normQ(q)
  const out = new Set([nq])
  for (const [k, v] of Object.entries(ALIASES)) {
    const nk = normQ(k)
    if (!nk) continue
    if (nq === nk || nq.includes(nk) || nk.includes(nq)) for (const alt of v) out.add(normQ(alt))
  }
  return [...out].filter(Boolean)
}
function searchIndex(index, q, limit) {
  const nq = normQ(q)
  if (!nq) return []
  const tokens = nq.split(' ').filter(Boolean)
  const scored = []
  for (const it of index.items) {
    const hay = normQ(it.title + ' ' + it.slug.replace(/-/g, ' '))
    let score = 0
    let miss = false
    for (const t of tokens) {
      if (!hay.includes(t)) { miss = true; break }
      score += new RegExp('(^| )' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(hay) ? 2 : 1
    }
    if (miss) continue
    if (hay.includes(nq)) score += 5
    if (normQ(it.title) === nq) score += 6
    scored.push({ slug: it.slug, title: it.title, score })
  }
  scored.sort((a, b) => b.score - a.score || a.title.length - b.title.length)
  return scored.slice(0, limit)
}
async function searchSite(q, limit = MAX_ROWS) {
  const cleaned = clean(String(q || ''))
  if (!cleaned) return []
  const seen = new Set()
  const out = []
  try {
    const url = `${SITE}/?search_param=animes&s=${encodeURIComponent(cleaned)}`
    const { status, text } = await fetchText(url, SITE + '/')
    if (status === 200) {
      const rx = /href="(https:\/\/witanime\.onl\/anime\/([^"\/]+)\/)"[^>]*>(?:<[^>]*>)*\s*([^<]{2,90})/g
      let m
      while ((m = rx.exec(text))) {
        const slug = m[2]
        const title = clean(unesc(m[3]))
        if (!title || seen.has(slug)) continue
        seen.add(slug)
        out.push({ slug, url: m[1], title })
        if (out.length >= limit) break
      }
    }
  } catch { /* نكمل بالفهرس */ }
  if (out.length) return out
  // بحث الموقع فاضي: بنطابق على فهرس الانمي المحفوظ
  const index = await getIndex()
  const merged = []
  const seen2 = new Set()
  for (const q2 of expandQuery(cleaned)) {
    for (const hit of searchIndex(index, q2, limit)) {
      if (seen2.has(hit.slug)) continue
      seen2.add(hit.slug)
      merged.push(hit)
      if (merged.length >= limit) break
    }
    if (merged.length >= limit) break
  }
  const hits = merged.map((it) => ({ slug: it.slug, url: `${SITE}/anime/${it.slug}/`, title: it.title }))
  return enrichTitles(hits)
}
async function episodesSite(slug) {
  const url = `${SITE}/anime/${slug}/`
  const { status, text } = await fetchText(url, SITE + '/')
  if (status !== 200) throw new Error(`صفحة الانمي ردت ${status}`)
  const seen = new Set()
  const out = []
  const rx = /href="(https:\/\/witanime\.onl\/episode\/([^"\/]+)\/)"[^>]*>(?:<[^>]*>)*\s*([^<]{0,90})/g
  let m
  while ((m = rx.exec(text))) {
    const epUrl = m[1]
    if (seen.has(epUrl)) continue
    seen.add(epUrl)
    const slugEp = decodeURIComponent(m[2])
    const numM = /الحلقة[-\s]*(\d+(?:\.\d+)?)/.exec(slugEp)
    out.push({ url: epUrl, label: numM ? `الحلقة ${numM[1]}` : clean(unesc(m[3])) || slugEp, number: numM ? Number(numM[1]) : null })
  }
  out.sort((a, b) => (a.number || 0) - (b.number || 0))
  return out
}
async function serversSite(epUrl) {
  const { status, text } = await fetchText(epUrl, SITE + '/')
  if (status !== 200) throw new Error(`صفحة الحلقة ردت ${status}`)
  const qualities = {}
  // جدول التحميل: الخادم + الجودة لكل صف
  for (const row of text.match(/<tr>[\s\S]*?<\/tr>/g) || []) {
    if (!row.includes('/download/?token=')) continue
    const hostM = /aria-label="([^"]+)"/.exec(row) || /class="hidden-s-down">\s*([^<]+)<\/span>/.exec(row)
    const qM = /class="badge">([^<]+)<\/span>/.exec(row)
    const tokM = /href="(https:\/\/witanime\.onl\/download\/\?token=[^"]+)"/.exec(row)
    if (!hostM) continue
    const host = clean(unesc(hostM[1])).toLowerCase()
    const q = qM ? clean(unesc(qM[1])) : ''
    qualities[host] = qualities[host] || { host, quals: [], download: null }
    if (q && !qualities[host].quals.includes(q)) qualities[host].quals.push(q)
    if (tokM) qualities[host].download = tokM[1]
  }
  // سيرفرات المشاهدة: الرابط المباشر للـ embed
  const servers = []
  const seen = new Set()
  for (const tag of text.match(/<[^>]*class="[^"]*episode-server[^"]*"[^>]*>/g) || []) {
    const du = /data-url="([^"]+)"/.exec(tag)
    if (!du) continue
    const url = unesc(du[1])
    if (seen.has(url)) continue
    seen.add(url)
    let host = '?'
    try { host = new URL(url).host.replace(/^www\./, '').toLowerCase() } catch { /* ignore */ }
    const info = qualities[host] || null
    servers.push({ host, url, quals: info ? info.quals.slice() : [], download: info ? info.download : null })
  }
  // أي خادم موجود في جدول التحميل ومش في المشاهدة يتضاف برضه
  for (const [host, info] of Object.entries(qualities)) {
    if (servers.some((s) => s.host === host)) continue
    servers.push({ host, url: null, quals: info.quals.slice(), download: info.download })
  }
  // السيرفرات اللي بتدي ملف فعلا تيجي الأول، والباقي بترتيب الصفحة
  const rank = (h) => (/vk/.test(h) ? 0 : /uqload/.test(h) ? 1 : /sendvid/.test(h) ? 2 : /mega|mp4upload|share4max|videa|ok\.ru|doodstream/.test(h) ? 4 : 3)
  servers.sort((a, b) => rank(a.host) - rank(b.host))
  return servers
}
function pickMedia(text) {
  const body = String(text).replace(/\\\//g, '/')
  const m3u8 = [...body.matchAll(/https?:\/\/[^\s"'<>\\]+?\.m3u8[^\s"'<>\\]*/g)].map((m) => m[0])
  const mp4 = [...body.matchAll(/https?:\/\/[^\s"'<>\\]+?\.mp4[^\s"'<>\\]*/g)].map((m) => m[0])
  const master = m3u8.find((u) => /master\.m3u8/.test(u))
  if (master || m3u8[0]) return { url: master || m3u8[0], kind: 'hls' }
  if (mp4.length) return { url: mp4[0], kind: 'mp4' }
  return null
}
function unpackJs(src) {
  const m = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)/.exec(src)
  if (!m) return null
  const [, payload, baseS, , wordsS] = m
  const base = Number(baseS)
  const words = wordsS.split('|')
  const decoded = payload.replace(/\b[0-9a-zA-Z]+\b/g, (w) => {
    const n = parseInt(w, base)
    return Number.isFinite(n) && n < words.length && words[n] ? words[n] : w
  })
  return decoded.replace(/\\\//g, '/')
}



// ────────────────────────────────────────────────────────────
//  4) فك السيرفرات: ميجا (API + AES يدوي)
// ────────────────────────────────────────────────────────────

function httpPostJson(url, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const data = Buffer.from(body)
    const req = https.request({
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': data.length, 'User-Agent': UA, ...headers },
    }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
      res.on('error', reject)
    })
    req.setTimeout(20000, () => { req.destroy(); reject(new Error('mega: timeout')) })
    req.on('error', reject)
    req.write(data)
    req.end()
  })
}
function parseMegaData(data) {
  const input = String(data).trim()
  let m = input.match(/mega\.nz\/embed#!([A-Za-z0-9_-]+)!([A-Za-z0-9_-]+)/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  m = input.match(/mega\.nz\/embed\/([A-Za-z0-9_-]+)#([A-Za-z0-9_-]+)/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  m = input.match(/mega\.nz\/embed\/([A-Za-z0-9_-]+)!([A-Za-z0-9_-]+)/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  m = input.match(/mega\.nz\/file\/([A-Za-z0-9_-]+)#([A-Za-z0-9_-]+)/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  m = input.match(/^([A-Za-z0-9_-]{6,12})#([A-Za-z0-9_-]{20,})$/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  m = input.match(/#!([A-Za-z0-9_-]+)!([A-Za-z0-9_-]+)/)
  if (m) return `https://mega.nz/file/${m[1]}#${m[2]}`
  if (input.startsWith('https://mega.nz')) return input
  return null
}
function megaDecryptChunk(data, aesKey, iv, startBlock) {
  const out = Buffer.alloc(data.length)
  const blocks = Math.ceil(data.length / 16)
  for (let i = 0; i < blocks; i += 1) {
    const n = startBlock + i
    const ctr = Buffer.alloc(16)
    ctr.writeUInt32BE(iv[0] >>> 0, 0)
    ctr.writeUInt32BE(iv[1] >>> 0, 4)
    ctr.writeUInt32BE(Math.floor(n / 0x100000000) >>> 0, 8)
    ctr.writeUInt32BE(n >>> 0, 12)
    const cipher = crypto.createCipheriv('aes-128-ecb', aesKey, null)
    cipher.setAutoPadding(false)
    const ks = Buffer.concat([cipher.update(ctr), cipher.final()])
    const s = i * 16
    const e = Math.min(s + 16, data.length)
    for (let j = s; j < e; j += 1) out[j] = data[j] ^ ks[j - s]
  }
  return out
}
async function resolveMega(megaData) {
  const megaUrl = parseMegaData(megaData)
  if (!megaUrl) throw new Error('ميجا: صيغة الرابط غير معروفة')
  const m = megaUrl.match(/mega\.nz\/file\/([A-Za-z0-9_-]+)#([A-Za-z0-9_-]+)/)
  if (!m) throw new Error('ميجا: تعذّر استخراج الـhandle/المفتاح')
  const [, handle, keyB64] = m
  const pad = keyB64.length % 4 === 0 ? '' : '='.repeat(4 - (keyB64.length % 4))
  const keyBuf = Buffer.from((keyB64 + pad).replace(/-/g, '+').replace(/_/g, '/'), 'base64')
  if (keyBuf.length < 32) throw new Error('ميجا: المفتاح قصير')
  const k = Array.from({ length: 8 }, (_, i) => keyBuf.readUInt32BE(i * 4))
  const aesKey = Buffer.alloc(16)
  for (let i = 0; i < 4; i += 1) aesKey.writeUInt32BE((k[i] ^ k[i + 4]) >>> 0, i * 4)
  const iv = [k[4] >>> 0, k[5] >>> 0]
  const raw = await httpPostJson(MEGA_API, JSON.stringify([{ a: 'g', g: 1, ad: 1, p: handle }]), {
    Origin: 'https://mega.nz',
    Referer: 'https://mega.nz/',
    Accept: 'application/json',
  })
  let parsed
  try { parsed = JSON.parse(raw) } catch { throw new Error('ميجا: رد غير صالح من الـAPI') }
  const info = parsed && parsed[0]
  if (typeof info === 'number') {
    const errs = { '-6': 'محجوبة على IP السيرفر (ETOOMANY)', '-9': 'الملف متمسوح', '-16': 'الحساب محظور', '-4': 'حد المعدل', '-3': 'حاول تاني' }
    throw new Error('ميجا: ' + (errs[String(info)] || 'خطأ ' + info))
  }
  if (!info || !info.g) throw new Error('ميجا: مفيش رابط تحميل مباشر')
  return { downloadUrl: info.g, size: info.s || 0, aesKey, iv }
}
function fetchMegaRange(downloadUrl, start, end, timeout) {
  return new Promise((resolve, reject) => {
    let parsed
    try { parsed = new URL(downloadUrl) } catch { return reject(new Error('ميجا: رابط التحميل غير صالح')) }
    const rangedPath = `${parsed.pathname}/${start}-${end}`
    const lib = parsed.protocol === 'https:' ? https : http
    const req = lib.request({
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: rangedPath + parsed.search,
      method: 'POST',
      headers: { 'User-Agent': UA, Accept: '*/*', 'Content-Length': 0, Connection: 'keep-alive' },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume()
        const next = res.headers.location.startsWith('http') ? res.headers.location : `${parsed.protocol}//${parsed.host}${res.headers.location}`
        return fetchMegaRange(next, start, end, timeout).then(resolve).catch(reject)
      }
      if (res.statusCode < 200 || res.statusCode >= 400) {
        res.resume()
        return reject(new Error('ميجا: HTTP ' + res.statusCode))
      }
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve(Buffer.concat(chunks)))
      res.on('error', reject)
    })
    req.setTimeout(timeout, () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end()
  })
}
async function fetchMegaRangeRetry(downloadUrl, start, end, timeout, retries = 4) {
  let lastErr
  for (let i = 0; i < retries; i += 1) {
    try {
      return await fetchMegaRange(downloadUrl, start, end, timeout)
    } catch (err) {
      lastErr = err
      const msg = String((err && err.message) || err)
      if (/ECONNRESET|ETIMEDOUT|socket hang up|timeout|ECONNREFUSED|HTTP 5/i.test(msg) && i < retries - 1) {
        await new Promise((r) => setTimeout(r, 1200 * (i + 1)))
        continue
      }
      throw lastErr
    }
  }
  throw lastErr
}
async function downloadMega(megaInfo, destPath) {
  const { downloadUrl, size, aesKey, iv } = megaInfo
  const out = fs.createWriteStream(destPath)
  let downloaded = 0
  try {
    for (let start = 0; start < size || size === 0; start += MEGA_CHUNK) {
      const end = size ? Math.min(start + MEGA_CHUNK - 1, size - 1) : start + MEGA_CHUNK - 1
      const raw = await fetchMegaRangeRetry(downloadUrl, start, end, 60000)
      if (!raw.length) break
      const dec = megaDecryptChunk(raw, aesKey, iv, start / 16)
      await new Promise((res, rej) => out.write(dec, (err) => (err ? rej(err) : res())))
      downloaded += raw.length
      if (size && start + MEGA_CHUNK >= size) break
      if (!size && raw.length < MEGA_CHUNK) break
    }
    await new Promise((res, rej) => out.end((err) => (err ? rej(err) : res())))
  } catch (err) {
    out.destroy()
    throw err
  }
  return downloaded
}

/**
 * witanime — ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍
 * بحث ويت انمي، قائمة الحلقات، السيرفرات والجودات، وتحميل الحلقة وارسالها في الشات.
 * البلقن بيسحب من witanime.onl بنفسه، مفيش أي API خارجي.
 * By Johan Dev
 */
async function megaResolve(server) {
  const info = await resolveMega(server.url)
  ensureTmp()
  sweepTmp()
  const out = path.join(TMP, 'mega_' + Date.now().toString(36) + '.mp4')
  await downloadMega(info, out)
  const bytes = fs.statSync(out).size
  const probe = await ffprobeLocal(out)
  if (!probe.duration || probe.duration < 60) {
    try { fs.unlinkSync(out) } catch { /* اتمسح */ }
    throw new Error('ملف ميجا مش فيديو صالح بعد الفك')
  }
  return { kind: 'file', file: out, bytes, duration: probe.duration, height: probe.height, quality: (probe.height || 0) + 'p', host: server.host, name: 'MEGA' }
}
async function megaProbe(server) {
  const info = await resolveMega(server.url)
  return { size: info.size, name: 'MEGA' }
}



// ────────────────────────────────────────────────────────────
//  5) فك السيرفرات: vk و HLS
// ────────────────────────────────────────────────────────────

function vkVariants(text) {
  const out = []
  for (const q of ['1080', '720', '480', '360']) {
    const m = new RegExp('"(url' + q + ')"\\s*:\\s*"([^"]+)"').exec(text)
    if (m) out.push({ quality: q + 'p', url: m[2].replace(/\\\//g, '/') })
  }
  return out
}
async function vkProbe(variants, referer, ua) {
  const ok = []
  for (const v of variants) {
    const info = await ffprobeRemote(v.url, referer, ua, 20000)
    const h = info.height || parseInt(v.quality, 10) || 0
    if (info.duration >= 60) ok.push({ quality: (h || 0) + 'p', height: h, url: v.url, duration: info.duration })
  }
  return ok
}
async function hlsInfo(masterUrl, referer, ua) {
  try {
    const r = await fetchText(masterUrl, referer, TIMEOUT, ua)
    if (r.status !== 200) return null
    const lines = String(r.text).split('\n')
    const out = []
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].includes('RESOLUTION=')) continue
      const m = /RESOLUTION=(\d+)x(\d+)/.exec(lines[i])
      if (!m) continue
      const next = (lines.slice(i + 1).find((l) => l.trim() && !l.trim().startsWith('#')) || '').trim()
      if (!next) continue
      try { out.push({ quality: m[2] + 'p', height: Number(m[2]), url: new URL(next, masterUrl).toString() }) } catch { /* لينك بايظ */ }
    }
    return out
  } catch { return null }
}
function ffprobeDuration(url, referer, ua = UA, ms = 45000) {
  return new Promise((resolve) => {
    const args = ['-v', 'error', '-user_agent', ua]
    if (referer) args.push('-headers', 'Referer: ' + referer + '\r\n')
    args.push('-show_entries', 'format=duration', '-of', 'csv=p=0', url)
    execFile('ffprobe', args, { timeout: ms }, (err, stdout) => {
      if (err) return resolve(0)
      const d = parseFloat(String(stdout).trim())
      resolve(Number.isFinite(d) ? d : 0)
    })
  })
}
function ffprobeRemote(url, referer, ua = UA, ms = 30000) {
  return new Promise((resolve) => {
    const args = ['-v', 'error', '-user_agent', ua]
    if (referer) args.push('-headers', 'Referer: ' + referer + '\r\n')
    args.push('-show_entries', 'format=duration', '-show_entries', 'stream=codec_type,height', '-of', 'json', url)
    execFile('ffprobe', args, { timeout: ms }, (err, stdout) => {
      if (err) return resolve({ duration: 0, height: 0 })
      try {
        const j = JSON.parse(stdout)
        const v = (j.streams || []).find((x) => x.codec_type === 'video') || {}
        resolve({ duration: parseFloat(j.format && j.format.duration) || 0, height: v.height || 0 })
      } catch { resolve({ duration: 0, height: 0 }) }
    })
  })
}
function ffprobeLocal(file) {
  return new Promise((resolve) => {
    execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-show_entries', 'stream=codec_type,height', '-of', 'json', file], { timeout: 60000 }, (err, stdout) => {
      if (err) return resolve({ duration: 0, height: 0 })
      try {
        const j = JSON.parse(stdout)
        const v = (j.streams || []).find((s) => s.codec_type === 'video') || {}
        resolve({ duration: parseFloat(j.format && j.format.duration) || 0, height: v.height || 0 })
      } catch { resolve({ duration: 0, height: 0 }) }
    })
  })
}
async function resolveServer(server, want) {
  if (isMegaServer(server)) return megaResolve(server)
  if (!server.url) throw new Error(`${server.host} ملوش رابط مشاهدة مباشر`)
  const origin = (() => { try { return new URL(server.url).origin + '/' } catch { return SITE + '/' } })()
  const isVk = isVkServer(server)
  const ua = isVk ? VK_UA : UA
  let text
  if (isVk) {
    text = await curlText(server.url, SITE + '/', ua)
    if (!text || text.length < 500) throw new Error(`${server.host} رد فاضي`)
  } else {
    const r = await fetchText(server.url, SITE + '/', TIMEOUT, ua)
    if (r.status !== 200) throw new Error(`${server.host} رد ${r.status}`)
    text = r.text
  }
  let media = pickMedia(text)
  let variants = []
  if (isVk) {
    const vars = vkVariants(text)
    if (vars.length) {
      const ok = await vkProbe(vars, origin, ua)
      if (ok.length) {
        variants = ok
        const chosen = (want && ok.find((v) => v.quality === want)) || ok[0]
        media = { url: chosen.url, kind: 'mp4', quality: chosen.quality, height: chosen.height || 0, duration: chosen.duration }
      }
    }
  }
  if (!media) {
    const unpacked = unpackJs(text)
    if (unpacked) media = pickMedia(unpacked)
  }
  if (!media) throw new Error(`${server.host} مشغّل جافاسكريبت، مفيش لينك مباشر`)
  if (media.kind === 'hls') {
    const vs = await hlsInfo(media.url, origin, ua)
    if (vs && vs.length) {
      const uniq = vs.filter((v, i, a) => a.findIndex((x) => x.height === v.height) === i).sort((a, b) => b.height - a.height)
      const chosen = (want && uniq.find((v) => v.quality === want)) || uniq[0]
      media = { url: chosen.url, kind: 'hls', quality: chosen.quality, height: chosen.height || 0, variants: uniq.map((v) => v.quality), variantList: uniq.map((v) => ({ quality: v.quality, url: v.url, height: v.height })) }
    }
  }
  const duration = media.duration || await ffprobeDuration(media.url, origin, ua)
  if (duration < 60) throw new Error(`${server.host} اللينك مدته ${Math.round(duration)} ثانية بس`)
  return { ...media, variants: variants.map((v) => v.quality), variantList: variants.map((v) => ({ quality: v.quality, height: v.height || 0, url: v.url, duration: v.duration })), referer: origin, duration, host: server.host, ua }
}



// ────────────────────────────────────────────────────────────
//  6) فحص السيرفرات قبل العرض
// ────────────────────────────────────────────────────────────

async function probeList(list, timeoutMs) {
  const results = await Promise.all(list.map(async (s) => {
    try {
      if (isMegaServer(s)) {
        const info = await withTimeout(megaProbe(s), Math.min(timeoutMs, 25000))
        return { srv: s, media: { kind: 'mega-pending', ...info } }
      }
      const media = await withTimeout(resolveServer(s, null), timeoutMs)
      media.speed = await measureSpeed(media.url, media.referer, media.ua)
      return { srv: s, media }
    } catch { return null }
  }))
  return results.filter(Boolean)
}
async function probeServers(epUrl) {
  const all = await serversSite(epUrl)
  const primary = all.filter((s) => s.url && !BLOCKED_HOST.test(s.host || '') && !BLOCKED_HOST.test(s.url || ''))
  let ok = await probeList(primary, 50000)
  // مفيش ولا سيرفر شغال؟ بنعمل محاولة تانية على السيرفرات المستثناة بمهلة قصيرة
  // عشان الحلقة متطلعش فاضية وفي سيرفر كان هينفع
  if (!ok.length) {
    const extra = all.filter((s) => s.url && BLOCKED_HOST.test(s.host || s.url || ''))
    if (extra.length) {
      console.log(`[wita] primary 0/${primary.length} — trying ${extra.length} extra servers`)
      ok = await probeList(extra, 22000)
    }
  }
  const num = (q) => parseInt(String(q || ''), 10) || 0
  // الأسرع الأول: قياس فعلي للسرعة، وبعده الجودة الأعلى
  ok.sort((a, b) => {
    const as = a.media.speed || 0
    const bs = b.media.speed || 0
    if (Math.abs(as - bs) > 0.3) return bs - as
    return num(bestQ(b.media)) - num(bestQ(a.media))
  })
  return ok
}
async function measureSpeed(url, referer, ua, bytes = 2097152) {
  const t0 = Date.now()
  try {
    const h = { 'user-agent': ua || UA }
    if (referer) h.referer = referer
    h.range = `bytes=0-${bytes - 1}`
    const r = await fetch(url, { headers: h })
    if (!r.ok && r.status !== 206) return 0
    const buf = Buffer.from(await r.arrayBuffer())
    const sec = Math.max(0.05, (Date.now() - t0) / 1000)
    return (buf.length / 1048576) / sec
  } catch { return 0 }
}
function bestQ(media) {
  if (!media) return ''
  const vl = media.variantList || []
  if (vl.length) return vl[0].quality
  return media.quality || (media.height ? media.height + 'p' : '')
}
function labelFor(media) {
  if (!media) return 'جودة غير معروفة'
  if (media.kind === 'mega-pending') return 'MEGA • الجودة زي ما هي في الملف'
  const fh = feasibleHeight(media.duration || 0, MAX_MB)
  const vl = (media.variantList || []).filter((v) => !v.height || v.height <= fh)
  if (vl.length > 1) return vl.map((v) => v.quality).join(' / ')
  if (vl.length === 1) return vl[0].quality
  // مفيش تفاصيل جودات: بنكتب الجودة الحقيقية للمصدر زي ما اتقاست
  if (media.height) return media.height + 'p'
  return `${fh}p (الجودة مش معروفة)`
}



// ────────────────────────────────────────────────────────────
//  7) التحميل والإرسال
// ────────────────────────────────────────────────────────────

async function parallelDownload(url, outPath, { referer, ua = UA, connections = 16 } = {}) {
  const headers = { 'user-agent': ua }
  if (referer) headers.referer = referer
  const t0 = Date.now()
  const probe = await fetch(url, { headers: { ...headers, range: 'bytes=0-0' } })
  const cr = probe.headers.get('content-range')
  const total = cr ? Number(String(cr).split('/')[1]) : Number(probe.headers.get('content-length') || 0)
  try { await probe.arrayBuffer() } catch { /* ignore */ }
  if (!total || probe.status !== 206) {
    const res = await fetch(url, { headers })
    if (!res.ok) throw new Error('تنزيل فشل: HTTP ' + res.status)
    await new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(outPath)
      Readable.fromWeb(res.body).on('error', reject).pipe(ws).on('finish', resolve).on('error', reject)
    })
    const bytes = fs.statSync(outPath).size
    return { bytes, ranged: false, connections: 1, secs: (Date.now() - t0) / 1000 }
  }
  const n = Math.max(1, Math.min(connections, Math.ceil(total / (4 * 1024 * 1024))))
  const chunk = Math.ceil(total / n)
  const fd = fs.openSync(outPath, 'w')
  fs.ftruncateSync(fd, total)
  fs.closeSync(fd)
  const parts = []
  for (let i = 0; i < n; i++) {
    const start = i * chunk
    const end = Math.min(total - 1, start + chunk - 1)
    if (start > end) break
    parts.push((async () => {
      const r = await fetch(url, { headers: { ...headers, range: `bytes=${start}-${end}` } })
      if (!r.ok && r.status !== 206) throw new Error('part HTTP ' + r.status)
      await new Promise((resolve, reject) => {
        const ws = fs.createWriteStream(outPath, { flags: 'r+', start })
        Readable.fromWeb(r.body).on('error', reject).pipe(ws).on('finish', resolve).on('error', reject)
      })
    })())
  }
  await Promise.all(parts)
  const size = fs.statSync(outPath).size
  if (size !== total) throw new Error(`تنزيـــل ناقـــص ${size}/${total}`)
  return { bytes: size, ranged: true, connections: n, secs: (Date.now() - t0) / 1000 }
}
function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let last = ''
    proc.stderr.on('data', (c) => { last = String(c).slice(-300) })
    proc.on('error', (e) => reject(new Error('ffmpeg مــش موجـــود: ' + e.message)))
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg فشــل: ' + clean(last).slice(0, 120)))))
  })
}
async function fetchEpisode(server, maxMB = MAX_MB, resolved = null) {
  ensureTmp()
  sweepTmp()
  const cap = Math.max(Number(maxMB) || MAX_MB, 8)
  const media = (resolved && resolved.kind !== 'mega-pending') ? resolved : await resolveServer(server, null)
  const duration = media.duration || 0
  const srcH = media.height || 0
  const targetH = media.encodeHeight || srcH || 0
  const tag = crypto.createHash('sha1').update(String(server.url || 'mega') + '|' + cap + '|' + targetH).digest('hex').slice(0, 12)
  const out = path.join(TMP, tag + '.mp4')
  // ميجا: الملف الأصلي جوه الحد يتبعت زي ما هو
  if (media.kind === 'file' && media.bytes <= cap * 1024 * 1024) {
    return { file: media.file, bytes: media.bytes, durationSec: Math.round(duration), source: media.host, height: media.height, quality: media.quality, raw: true }
  }
  const input = media.kind === 'file'
    ? ['-i', media.file]
    : ['-user_agent', media.ua || UA, '-headers', 'Referer: ' + media.referer + '\r\n', '-i', media.url]
  // 1) نفس الجودة الحقيقية من غير إعادة ترميز
  const needsShrink = srcH && targetH && targetH < srcH
  if (!needsShrink) {
    const copyOut = path.join(TMP, tag + '_copy.mp4')
    try {
      if (media.kind === 'mp4' && media.url) {
        const dl = await parallelDownload(media.url, copyOut, { referer: media.referer, ua: media.ua })
        console.log(`[witanime] download ${dl.bytes} bytes in ${dl.secs.toFixed(1)}s = ${(dl.bytes / 1048576 / dl.secs).toFixed(2)} MB/s (${dl.connections} conn)`)
        if (dl.bytes <= cap * 1024 * 1024) {
          const info = await ffprobeLocal(copyOut)
          const h = info.height || srcH
          return { file: copyOut, bytes: dl.bytes, durationSec: Math.round(duration || info.duration), source: media.host, height: h, quality: h + 'p', raw: true, speed: (dl.bytes / 1048576 / dl.secs) }
        }
        try { fs.unlinkSync(copyOut) } catch { /* اتمسح */ }
      } else {
        await runFfmpeg(['-y', ...input, '-c', 'copy', '-movflags', '+faststart', '-nostats', '-loglevel', 'error', copyOut])
        const bytes = fs.statSync(copyOut).size
        if (bytes <= cap * 1024 * 1024) {
          const info = await ffprobeLocal(copyOut)
          const h = info.height || srcH
          return { file: copyOut, bytes, durationSec: Math.round(duration || info.duration), source: media.host, height: h, quality: h + 'p', raw: true }
        }
        try { fs.unlinkSync(copyOut) } catch { /* اتمسح */ }
      }
    } catch (e) { try { fs.unlinkSync(copyOut) } catch { /* اتمسح */ } console.log('[witanime] copy path failed: ' + (e && e.message)) }
  }
  // 2) إعادة ترميز بالجودة الحقيقية المطلوبة جوه الحد
  const targetBits = cap * 1024 * 1024 * 8
  const audioKbps = 96
  const videoKbps = Math.min(Math.max(150, Math.round(targetBits / Math.max(duration, 60) / 1000) - audioKbps - 12), 6000)
  const height = Math.min(targetH || feasibleHeight(duration, cap), 1080) || 480
  await runFfmpeg(['-y', ...input, '-c:v', 'libx264', '-preset', 'veryfast', '-vf', 'scale=-2:' + height,
    '-b:v', videoKbps + 'k', '-maxrate', Math.round(videoKbps * 1.15) + 'k', '-bufsize', Math.round(videoKbps * 2) + 'k',
    '-c:a', 'aac', '-b:a', audioKbps + 'k', '-ac', '2', '-movflags', '+faststart', '-nostats', '-loglevel', 'error', out])
  const real = await ffprobeLocal(out)
  const realH = real.height || height
  return { file: out, bytes: fs.statSync(out).size, durationSec: Math.round(duration || real.duration), source: media.host, height: realH, quality: realH + 'p' }
}



// ────────────────────────────────────────────────────────────
//  8) التدفق: بحث → حلقات → سيرفر → جودة
// ────────────────────────────────────────────────────────────

async function sendList(conn, m, usedPrefix, title, rows, sections, buttonTitle) {
  const secs = sections || [{ title: '⌗╏' + styled('results'), rows }]
  try {
    const button = { name: 'single_select', buttonParamsJson: JSON.stringify({ title: buttonTitle || styled('results'), sections: secs }) }
    const msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: { message: { interactiveMessage: {
        body: { text: title },
        footer: { text: `${DIV}\n${BOT}` },
        nativeFlowMessage: { buttons: [button] }
      } } }
    }, { userJid: conn.user.id, quoted: m })
    return await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch {
    let txt = ''
    secs.flatMap((s) => s.rows).forEach((r, i) => { txt += `*${i}.* ${r.title}\n> ${r.description}\n` })
    return conn.sendMessage(m.chat, { text: `${title}\n\n${txt}\n${DIV}\n${MADE}\n${DIV}` }, { quoted: m })
  }
}
async function search(conn, m, usedPrefix, words) {
  await m.react('⏳')
  try {
    const results = (await searchSite(words, MAX_ROWS)).slice(0, MAX_ROWS)
    if (!results.length) throw new Error('مفيش نتايج للاسم ده')
    setSession(m.sender, { mode: 'search', results, query: words })
    await m.react('')
    const rows = results.map((r, i) => ({ id: `${usedPrefix}ويت ${i + 1}`, title: short(r.title, 45), description: 'مسلسل' }))
    return sendList(conn, m, usedPrefix,
      `${DIV}\n*⌗╏${styled('witanime')} — ${short(words, 40)}*\n*⌗╏${results.length} ${styled('results')}*\n${DIV}`, rows)
  } catch (e) {
    await m.react('')
    await m.reply(frame(L(`${styled('search')} : ${styled('failed')}`), L(short(e.message || e, 120))))
  }
}
async function episodes(conn, m, usedPrefix, anime) {
  await m.react('⏳')
  try {
    const list = await episodesSite(anime.slug)
    if (!list.length) throw new Error('الانمي ده ملهوش حلقات مضافة')
    // بنعرض أول ١٠ حلقات بالترتيب: الاختيار ١ = الحلقة ١، وأي رقم أكبر بيتطابق مع رقم الحلقة
    const shown = list.slice(0, MAX_ROWS)
    setSession(m.sender, { mode: 'episodes', anime, episodes: shown, all: list })
    await m.react('')
    const rows = shown.map((e, i) => ({
      id: `${usedPrefix}ويت ${i + 1}`,
      title: `${i + 1}. ${short(e.label, 45)}`,
      description: e.number ? `حلقة ${e.number}` : 'حلقة'
    }))
    return sendList(conn, m, usedPrefix,
      `${DIV}\n*⌗╏${styled('witanime')} — ${short(anime.title, 45)}*\n*⌗╏${list.length} ${styled('episodes')}*\n${DIV}`,
      rows, null, styled('episodes'))
  } catch (e) {
    await m.react('')
    await m.reply(frame(L(`${styled('episodes')} : ${styled('failed')}`), L(short(e.message || e, 120))))
  }
}
async function serverList(conn, m, usedPrefix, anime, ep) {
  await m.react('⏳')
  try {
    const found = await probeServers(ep.url)
    if (!found.length) throw new Error('مفيش سيرفر شغال للحلقة دي دلوقتي')
    setSession(m.sender, { mode: 'servers', anime, ep, servers: found })
    await m.react('')
    const rows = found.slice(0, MAX_ROWS).map((it, i) => ({
      id: `${usedPrefix}ويت ${i + 1}`,
      title: `${i + 1}. ${it.srv.host}`,
      description: labelFor(it.media)
    }))
    return sendList(conn, m, usedPrefix,
      `${DIV}\n*⌗╏${styled('witanime')} — ${short(anime.title, 40)}*\n*⌗╏${short(ep.label, 30)} • ${found.length} ${styled('servers')}*\n*⌗╏${styled('pick')} ${usedPrefix}ويت <الرقـــم>*\n${DIV}`,
      rows, null, styled('servers'))
  } catch (e) {
    await m.react('')
    await m.reply(frame(L(`${styled('servers')} : ${styled('failed')}`), L(short(e.message || e, 120))))
  }
}
async function sendEpisode(conn, m, anime, ep, server, maxMB, media) {
  const job = await fetchEpisode(server, maxMB || MAX_MB, media || null)
  const name = `${short(cleanTitle(anime.title || 'witanime') || 'witanime', 45)} - ${ep.number ?? ''}.mp4`.replace(/\s+-\.mp4$/, '.mp4')
  const sizeMB = Math.round(job.bytes / 1048576)
  const caption = `${DIV}\n${L(styled('witanime'))}\n${L(short(cleanTitle(anime.title || ''), 70))}\n${L(`${styled('episode')} ${ep.number ?? ''} • ${sizeMB} MB • ${job.quality || job.height + 'p'} • ${server.host}`)}\n${BOT}\n${DIV}`
  try {
    return await conn.sendMessage(m.chat, {
      document: { url: job.file },
      mimetype: 'video/mp4',
      fileName: name,
      caption
    }, { quoted: m })
  } finally {
    setTimeout(() => { try { fs.unlinkSync(job.file) } catch { /* اتمسح */ } }, 60000)
  }
}
async function send(conn, m, anime, ep, server, media) {
  await m.react('⏳')
  if (media && media.kind === 'link') {
    await m.react('')
    return m.reply(frame(L(`${styled('witanime')} — ${styled('episode')}`), L(short(cleanTitle(anime.title || ''), 50)), L(`${ep.number ?? ''} • ${ep.url}`)))
  }
  await m.reply(frame(
    L(`${styled('witanime')} : ${styled('preparing')}`),
    L(short(cleanTitle(anime.title || ''), 60)),
    L(`${styled('episode')} ${ep.number ?? ''} • ${server.host}${media && media.quality ? ' • ' + media.quality : ''}`),
    L('الحلقة بتتحمّل وتتظبط عشان تتبعت، استنى دقيقة أو دقيقتين')))
  try {
    await sendEpisode(conn, m, anime, ep, server, MAX_MB, media)
    await m.react('')
  } catch (e) {
    const msg = clean(e.message || e)
    await m.react('')
    const small = feasibleHeight((media && media.duration) || 0, 88)
    return m.reply(frame(
      L(`${styled('send')} : ${styled('failed')}`),
      L(short(msg, 130)),
      L(`ممكـــن أبعتلـــك ${small}p حقيقيـــة بــدل الحجـــم الكبيـــر، أو لينـــك الحلقـــة`),
      L(short(ep.url, 120))))
  }
}
async function qualityStep(conn, m, usedPrefix, anime, ep, item) {
  await m.react('⏳')
  const media = item.media || {}
  const dur = media.duration || 0
  const fh = feasibleHeight(dur, MAX_MB)
  const srcH = media.height || 0
  const vl = (media.variantList || []).filter((v) => !v.height || v.height <= fh)
  const rowsOf = (opts) => opts.map((o, i) => ({ id: `${usedPrefix}ويت ${i + 1}`, title: `${i + 1}. ${o.label}`, description: item.srv.host }))
  const title = `${DIV}\n*⌗╏${styled('witanime')} — ${short(anime.title, 40)}*\n*⌗╏${short(ep.label, 30)} • ${item.srv.host}*\n*⌗╏${styled('pick')} ${usedPrefix}ويت <الرقـــم>*\n${DIV}`
  // مفيش جودة حقيقية تنفع جوه حد الواتساب: بنقوله الحقيقة ونسيبه يختار
  if (!vl.length) {
    const opts = [
      { label: `${fh}p حقيقية — أعلى حاجة تنفع بالحجم المسموح`, media: { ...media, quality: fh + 'p', encodeHeight: fh, variantList: [] } },
      { label: 'لينك الحلقة بدل التحميل', media: { kind: 'link', url: ep.url } }
    ]
    setSession(m.sender, { mode: 'quality', anime, ep, server: item.srv, quals: opts })
    await m.react('')
    return sendList(conn, m, usedPrefix,
      `${DIV}\n*⌗╏${styled('witanime')} — ${short(anime.title, 40)}*\n*⌗╏${short(ep.label, 30)} • ${item.srv.host}*\n*⌗╏الجـــودة الأصليـــة ${srcH ? srcH + 'p' : 'مش معروفة'} — الحجـــم المسمـــوح بيسمـــح بحــد ${fh}p\n${DIV}`,
      rowsOf(opts), null, styled('quality'))
  }
  if (vl.length < 2) {
    await m.react('')
    const h = vl[0].height || srcH || fh
    return send(conn, m, anime, ep, item.srv, { ...media, url: vl[0].url || media.url, quality: h + 'p', encodeHeight: h, variantList: [] })
  }
  const quals = vl.map((v) => ({ label: v.quality, media: { ...media, url: v.url, quality: v.quality, encodeHeight: v.height || 0, variantList: [] } }))
  setSession(m.sender, { mode: 'quality', anime, ep, server: item.srv, quals })
  await m.react('')
  return sendList(conn, m, usedPrefix, title, rowsOf(quals), null, styled('quality'))
}
async function pick(conn, m, usedPrefix, n) {
  const s = getSession(m.sender)
  if (!s) return m.reply(frame(L(styled('no session')), L(`ابعـــت ${usedPrefix}ويت <اســم الانمـــي> الـــأول`)))
  if (s.mode === 'search') {
    const item = s.results[n - 1]
    if (!item) return m.reply(frame(L(`${styled('pick')} : ${styled('out of range')}`), L(`من 1 لـ ${s.results.length}`)))
    return episodes(conn, m, usedPrefix, item)
  }
  if (s.mode === 'episodes') {
    const ep = s.episodes[n - 1] || (s.all || []).find((e) => Number(e.number) === Number(n))
    if (!ep) return m.reply(frame(L(`${styled('episode')} : ${styled('not found')}`)))
    return serverList(conn, m, usedPrefix, s.anime, ep)
  }
  if (s.mode === 'servers') {
    const item = s.servers[n - 1]
    if (!item) return m.reply(frame(L(`${styled('pick')} : ${styled('out of range')}`), L(`من 1 لـ ${s.servers.length}`)))
    return qualityStep(conn, m, usedPrefix, s.anime, s.ep, item)
  }
  if (s.mode === 'quality') {
    const q = s.quals[n - 1]
    if (!q) return m.reply(frame(L(`${styled('pick')} : ${styled('out of range')}`), L(`من 1 لـ ${s.quals.length}`)))
    return send(conn, m, s.anime, s.ep, s.server, q.media)
  }
  return m.reply(frame(L(`${styled('pick')} : ${styled('start again')}`)))
}
async function followChannels(conn) {
  if (!conn || followed.has(conn) || typeof conn.newsletterFollow !== 'function') return
  followed.add(conn)
  for (const ch of CHANNELS) {
    try { await conn.newsletterFollow(ch.id) } catch { /* متابع قبل كده أو واتساب رفض */ }
  }
}



// ────────────────────────────────────────────────────────────
//  9) الهاندلر
// ────────────────────────────────────────────────────────────

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  followChannels(conn).catch(() => {})
  const body = clean(text || args.join(' '))
  if (!body) {
    return m.reply(frame(
      L(`${styled('witanime')} — ${styled('search')} + ${styled('download')}`),
      L(`ابعـــت ${usedPrefix}ويت <اســم الانمـــي>`),
      L(`مثـــال: ${usedPrefix}ويت one piece`),
      L(`وبعديـــن ${usedPrefix}ويت <الرقـــم> للاختيـــار: الانمـــي، الحلقـــة، السيرفـــر`)))
  }
  if (/^\d+$/.test(body)) return pick(conn, m, usedPrefix, Number(body))
  return search(conn, m, usedPrefix, body)
}

handler.help = ['ويت <اسم>', 'ويت <رقم>']
handler.tags = ['anime']
handler.command = ['ويت', 'witanime', 'wita']

export default handler
