import { deco } from '../core/deco.js'
import fetch from 'node-fetch'
import * as cheerio from 'cheerio'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

const BASE = 'https://aflaam.com'
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'
const MAX_FILE_BYTES = 500 * 1024 * 1024
const SESSIONS = new Map()
const TTL = 20 * 60 * 1000

function abs(value, base = BASE) { try { return new URL(value, base).href } catch { return '' } }
function clean(value) { return String(value || '').replace(/\s+/g, ' ').trim() }
function digits(value) { return String(value || '').replace(/[٠-٩]/g, x => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[۰-۹]/g, x => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))) }
function saveSession(jid, data) { SESSIONS.set(jid, { ...data, exp: Date.now() + TTL }) }
function getSession(jid) { const x = SESSIONS.get(jid); if (!x || Date.now() > x.exp) { SESSIONS.delete(jid); return null } x.exp = Date.now() + TTL; return x }
function numberFrom(value) { return Number(digits(value).match(/\d+/)?.[0] || '') || null }
function titleOf($, el) { return clean($(el).attr('title') || $(el).find('h1,h2,h3,.title,.movie-title,.BottomTitle').first().text() || $(el).text()) }
function imageOf($, el) { return abs($(el).find('img').attr('data-src') || $(el).find('img').attr('data-lazy-src') || $(el).find('img').attr('src') || '') }
function isInternal(url) { try { return new URL(url).origin === BASE } catch { return false } }

async function html(url, referer = BASE) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'ar,en;q=0.9', Referer: referer }, redirect: 'follow', signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`تعذر تحميل الصفحة (${res.status})`)
  return res.text()
}

function parseQuality(text, url) {
  const t = clean(text), match = t.match(/(?:2160|1440|1080|720|480|360)\s*p?/i) || url.match(/(?:2160|1440|1080|720|480|360)p?/i)
  return match ? match[0].replace(/\s+/g, '') : t || 'الجودات المتاحة'
}

export async function searchAflaam(query) {
  const $ = cheerio.load(await html(`${BASE}/search?q=${encodeURIComponent(query)}`)), out = [], seen = new Set()
  $('a[href*="/movie/"], a[href*="/series/"]').each((_, el) => {
    const url = abs($(el).attr('href')), title = titleOf($, el)
    if (!isInternal(url) || !title || seen.has(url)) return
    seen.add(url)
    const type = /\/movie\//i.test(url) ? 'movie' : 'series'
    out.push({ title, url, type, img: imageOf($, el), rating: clean($(el).find('.rating,.imdb,.rate').text()) || null })
  })
  return out.slice(0, 30)
}

function parseQualitiesFromPage($, pageUrl) {
  const links = [], seen = new Set()
  $('a[href*="/download/"], a.link-download').each((_, el) => {
    const url = abs($(el).attr('href'), pageUrl), title = clean($(el).text())
    if (!url || seen.has(url)) return
    seen.add(url); links.push({ title: parseQuality(title, url), url, size: title.match(/\d+(?:\.\d+)?\s*(?:GB|MB)/i)?.[0] || null })
  })
  return links
}

async function labelDownloadQualities(items, referer) {
  return Promise.all(items.map(async item => {
    try {
      const $ = cheerio.load(await html(item.url, referer))
      const fileName = $('a.download[download], a.file-name.download, a.download[href]').map((_, el) => $(el).attr('download') || $(el).attr('href')).get().find(x => /^https?:\/\//i.test(x || '')) || ''
      const label = parseQuality(fileName, fileName)
      return { ...item, title: /^جودة متاحة$/i.test(label) ? item.title : label, fileName }
    } catch { return item }
  }))
}

function parseEpisodes($, pageUrl) {
  const out = [], seen = new Set()
  $('a[href*="/episode/"]').each((_, el) => {
    const url = abs($(el).attr('href'), pageUrl), title = titleOf($, el)
    if (!url || seen.has(url)) return
    seen.add(url)
    const n = Number(digits(url + ' ' + title).match(/(?:الحلقة|episode[-_ ]?)(\d+)/i)?.[1] || digits(title).match(/\d+/)?.[0] || '') || out.length + 1
    out.push({ title: title || `الحلقة ${n}`, episode: n, url, img: imageOf($, el) })
  })
  return out.sort((a, b) => a.episode - b.episode)
}

function parseSeasonsFromSearch(results, selected) {
  const base = selected.url.match(/\/series\/\d+\/([^/?#]+)/i)?.[1] || ''
  const stem = base.replace(/-(?:\d+)(?:-\d+)?$/, '').replace(/-(?:\d+)$/, '')
  return results.filter(x => x.type === 'series').filter(x => {
    const slug = x.url.match(/\/series\/\d+\/([^/?#]+)/i)?.[1] || ''
    return slug === base || slug.startsWith(`${stem}-`)
  }).map(x => ({ title: x.title, url: x.url, season: numberFrom(x.title + ' ' + x.url) }))
}

export async function getMedia(url, searchResults = []) {
  const htmlText = await html(url)
  const $page = cheerio.load(htmlText)
  const title = clean($page('h1').first().text()) || clean($page('meta[property="og:title"]').attr('content')) || 'ᥙᥒ𝗍𝗂𝗍ᥣᥱժ'
  const cover = abs($page('meta[property="og:image"]').attr('content') || '')
  if (/\/movie\//i.test(url)) return { type: 'movie', title, cover, url, qualities: await labelDownloadQualities(parseQualitiesFromPage($page, url), url) }
  const eps = parseEpisodes($page, url)
  const seasons = parseSeasonsFromSearch(searchResults, { url })
  if (!seasons.length) seasons.push({ title, url, season: numberFrom(title + ' ' + url), episodes: eps })
  else for (const season of seasons) { if (season.url === url) season.episodes = eps; else { try { season.episodes = parseEpisodes(cheerio.load(await html(season.url)), season.url) } catch { season.episodes = [] } } }
  return { type: 'series', title, cover, seasons: seasons.filter(x => x.episodes?.length || x.url === url).sort((a, b) => (a.season || 0) - (b.season || 0)) }
}

export async function getEpisodeQualities(url) {
  const $ = cheerio.load(await html(url)), links = parseQualitiesFromPage($, url)
  return links.length ? labelDownloadQualities(links, url) : [{ title: 'الجودات المتاحة', url }]
}

async function directFile(url, referer, depth = 0) {
  if (depth > 2) throw new Error('معرفــتش أوصــل للمــلف المباشــر')
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'video/*,application/octet-stream,*/*', Referer: referer || BASE }, redirect: 'follow', signal: AbortSignal.timeout(180000) })
  if (!res.ok) throw new Error(`فشل تنزيل الملف HTTP ${res.status}`)
  const type = String(res.headers.get('content-type') || '').toLowerCase(), size = Number(res.headers.get('content-length') || 0)
  if (size > MAX_FILE_BYTES) throw new Error(`حجم الملف يتجاوز ${Math.round(MAX_FILE_BYTES / 1024 / 1024)}MB`)
  if (!type.includes('text/html') && !type.includes('xhtml')) {
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.length > MAX_FILE_BYTES) throw new Error('حجم الملف أكبر من الحد المسموح')
    if (!buffer.length) throw new Error('الملف فاضي')
    const ext = type.includes('webm') ? 'webm' : type.includes('matroska') ? 'mkv' : 'mp4'
    return { buffer, mimetype: type || 'video/mp4', fileName: `aflaam-${Date.now()}.${ext}` }
  }
  const $ = cheerio.load(Buffer.from(await res.arrayBuffer()).toString('utf8'))
  const next = $('a[download][download],a[download],video source[src],video[src],meta[property="og:video"]').map((_, el) => $(el).attr('download') || $(el).attr('src') || $(el).attr('content')).get().map(x => abs(x, url)).find(Boolean)
  if (!next) throw new Error('صفحــة الأفــلام مفيهــاش ليــنك فيديــو مباشــر')
  return directFile(next, url, depth + 1)
}

export async function downloadQuality(quality, referer) {
  const page = await html(quality.url, referer), $ = cheerio.load(page)
  const target = $('a.download[download], a.file-name.download, a.download[href]').map((_, el) => $(el).attr('download') || $(el).attr('href')).get().filter(x => /^https?:\/\//i.test(x || '')).map(x => abs(x, quality.url)).find(Boolean)
  if (target) return directFile(target, quality.url)
  const source = $('source[src],video[src]').map((_, el) => $(el).attr('src')).get().map(x => abs(x, quality.url)).find(Boolean)
  if (source) return directFile(source, quality.url)
  throw new Error('ليــنك المــلف المباشــر مش موجــود')
}

// ═══════════════════════════════════════════════════
//  دالة الإرسال الحديثة (أزرار + نص بديل)
// ═══════════════════════════════════════════════════
async function list(conn, chat, quoted, title, rows) {
  try {
    const button = {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({
        title: 'اختر',
        sections: [{ title, rows }],
      }),
    }

    const msg = generateWAMessageFromContent(
      chat,
      {
        viewOnceMessage: {
          message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: {
              body: { text: title },
              footer: { text: 'MADE BY Johan' },
              header: { hasMediaAttachment: false },
              nativeFlowMessage: { buttons: [button] },
            },
          },
        },
      },
      { userJid: conn.user.jid, quoted }
    )

    return conn.relayMessage(chat, msg.message, { messageId: msg.key.id })
  } catch (e) {
    console.error('[list] fallback:', e.message)
    let text = `${title}\n\n`
    rows.forEach((r, i) => { text += `*${i + 1}.* ${r.title}\n` })
    text += `\n اكتب: ${rows[0]?.id?.split(' ')[0] || '.'} <الرقم>`
    return conn.sendMessage(chat, { text }, { quoted })
  }
}

const handler = async (m, { conn, text, usedPrefix, command }) => {
  const cmd = clean(command).toLowerCase(), uid = `${m.chat}:${m.sender}`, s = getSession(uid)
  if (['افلام', 'aflaam', 'فلام', 'فيلم', 'movie', 'مسلسل', 'series'].includes(cmd)) {
    if (!text) return m.reply(deco(`استخـــدم: ${usedPrefix}${command} اســم الفيلـــم أو المسلســـل`))
    let status
    try {
      status = await conn.sendMessage(m.chat, { text: deco(`جـــاري البحـــث عــن: ${text.trim()}`) }, { quoted: m })
      const results = await searchAflaam(text.trim())
      try { if (status?.key) await conn.sendMessage(m.chat, { delete: status.key }) } catch {}
      if (!results.length) throw new Error('صفحــة الأفــلام مرجّعــتش نتايــج')
      saveSession(uid, { step: 'result', results })
      return list(conn, m.chat, m, ` نتائـــج: ${text}`, results.map((x, i) => ({ id: `${usedPrefix}aflaam_sel ${i}`, title: `${i + 1}. ${x.title.slice(0, 55)}` })))
    } catch (e) { try { if (status?.key) await conn.sendMessage(m.chat, { delete: status.key }) } catch {}; return m.reply(deco(`فشــل البحـــث: ${e.message}`)) }
  }
  if (cmd === 'aflaam_sel') {
    const i = Number(text.trim()); if (!Number.isInteger(i) || !s?.results?.[i]) return m.reply('*جلســة البحــث انتهــت*')
    try {
      const data = await getMedia(s.results[i].url, s.results)
      if (data.type === 'movie') { saveSession(uid, { step: 'quality', qualities: data.qualities, title: data.title }); return list(conn, m.chat, m, ` جودات ${data.title}`, data.qualities.map((x, j) => ({ id: `${usedPrefix}aflaam_quality ${j}`, title: `${x.title}${x.size ? ` — ${x.size}` : ''}` }))) }
      saveSession(uid, { step: 'season', seasons: data.seasons, title: data.title })
      return list(conn, m.chat, m, ` مواسم ${data.title}`, data.seasons.map((x, j) => ({ id: `${usedPrefix}aflaam_season ${j}`, title: x.title.slice(0, 55) })))
    } catch (e) { return m.reply(deco(`فشــل فتــح العمـــل: ${e.message}`)) }
  }
  if (cmd === 'aflaam_season') {
    const i = Number(text.trim()); if (!Number.isInteger(i) || !s?.seasons?.[i]) return m.reply('*جلســة المســلــســل انتهــت*')
    const eps = s.seasons[i].episodes || []
    if (!eps.length) return m.reply('*مفيــش حلقــات للمســلــســل ده*')
    saveSession(uid, { step: 'episode', episodes: eps, title: s.title })
    return list(conn, m.chat, m, ` حلقات ${s.seasons[i].title}`, eps.map((x, j) => ({ id: `${usedPrefix}aflaam_ep ${j}`, title: `${x.episode}. ${x.title.slice(0, 45)}` })))
  }
  if (cmd === 'aflaam_ep') {
    const i = Number(text.trim()); if (!Number.isInteger(i) || !s?.episodes?.[i]) return m.reply('*جلســة الحلقــة انتهــت*')
    try { const qualities = await getEpisodeQualities(s.episodes[i].url); saveSession(uid, { step: 'quality', qualities, episode: s.episodes[i] }); return list(conn, m.chat, m, ` جودات الحلقة ${s.episodes[i].episode}`, qualities.map((x, j) => ({ id: `${usedPrefix}aflaam_quality ${j}`, title: `${x.title}${x.size ? ` — ${x.size}` : ''}` }))) } catch (e) { return m.reply(`* فشــل استخـــراج الجـــودات:* ${e.message}`) }
  }
  if (cmd === 'aflaam_quality') {
    const i = Number(text.trim()); if (!Number.isInteger(i) || !s?.qualities?.[i]) return m.reply('*جلســة الجــودة انتهــت*')
    try { await m.reply('*بحمّــل المــلف وببعتــه في الشــات...*'); const file = await downloadQuality(s.qualities[i], s.episode?.url || BASE); return conn.sendMessage(m.chat, { document: file.buffer, mimetype: file.mimetype, fileName: file.fileName, caption: `* تــم إرســـال الملـــف مــن Aflaam*\n*الجـــودة:* ${s.qualities[i].title}` }, { quoted: m }) } catch (e) { return m.reply(`* فشــل التنزيـــل:* ${e.message}`) }
  }
}

handler.help = ['افلام <اسم الفيلم أو المسلسل>']
handler.tags = ['movies']
handler.command = ['افلام', 'فلام', 'aflaam', 'فيلم', 'movie', 'مسلسل', 'series', 'aflaam_sel', 'aflaam_season', 'aflaam_ep', 'aflaam_quality']
handler.limit = 2
export default handler