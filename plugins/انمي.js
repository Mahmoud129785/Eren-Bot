import pkg from '@whiskeysockets/baileys'
import axios from 'axios'
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { spawn } from 'child_process'

const { generateWAMessageFromContent, prepareWAMessageMedia } = pkg

// ================== إعدادات ==================
const SCRAPEDO_TOKEN = process.env.SCRAPEDO_TOKEN || '0e4001c457004321bab7b77672c7347c9a60e76b278'

// حدود واتساب الحقيقية
const WA_VIDEO_MAX = 15.5 * 1024 * 1024   // 16 MB حد الفيديو المرسل في الشات
const WA_DOC_MAX   = 95   * 1024 * 1024   // 100 MB حد المستند
const DL_TIMEOUT   = 180000

const COOLDOWN = 8000
if (!global.__an3rbLast) global.__an3rbLast = new Map()
if (!global.__an3rbSessions) global.__an3rbSessions = new Map()
const lastUse = global.__an3rbLast
const sessions = global.__an3rbSessions
const SESSION_TTL = 5 * 60 * 1000

function _r(s) {
  return s.split('+').map(t => t.trim().replace(/[()']/g, '')).join('')
}

const DEFAULT_IMAGE = _r("('https') + '://' + 'i.postimg' + ('.') + 'cc' + '/bS01zQwK/upload-1767808833485.jpg'")
const BASE_URL = _r("('https') + '://' + 'anime3rb' + ('.') + 'com'")
const SCRAPEDO_URL = _r("('https') + '://' + 'scrape' + ('.') + 'do' + '/render'")

const SEP = '*⎔ • ╃┉═ ⌯ ━ ⊱⚔️⊰ ━ ⌯ ═┉╄ • ⎔*'
const E = '🎬'
const L = (t, e = E) => `\u200f*˼${e}˹┆↜﹝${t}﹞*`
const KV = (k, v, e = E) => `\u200f*˼${e}˹┆${k} ↜﹝${v}﹞*`
const Q = t => `> *﹝${t}﹞*`
const box = (...l) => [SEP, ...l, SEP].join('\n')

const mb = n => (n / 1024 / 1024).toFixed(1) + ' MB'

function setSession(sender, data) {
  sessions.set(sender, Object.assign({}, data, { ts: Date.now() }))
  setTimeout(() => sessions.delete(sender), SESSION_TTL)
}
function getSession(sender) {
  const s = sessions.get(sender)
  if (!s) return null
  if (Date.now() - s.ts > SESSION_TTL) { sessions.delete(sender); return null }
  return s
}

// ================== جلب الصفحات ==================
async function fetchViaScrapeDo(targetUrl) {
  const params = new URLSearchParams({
    token: SCRAPEDO_TOKEN,
    url: targetUrl,
    render: 'true',
    super: 'true'
  })
  const res = await axios.get(`${SCRAPEDO_URL}?${params}`, { timeout: 60000 })
  return res.data
}

async function fetchPage(targetUrl) {
  try {
    const res = await axios.get(targetUrl, {
      timeout: 60000,
      headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' }
    })
    return res.data
  } catch (_) {}
  try { return await fetchViaScrapeDo(targetUrl) }
  catch (_) { throw new Error('تعذّر جلب الصفحة دلوقتي، جرّب تاني بعد شوية.') }
}

// ================== الأنمي ==================
async function searchAnime(query) {
  const html = await fetchPage(`${BASE_URL}/search?q=${encodeURIComponent(query)}`)
  const parts = String(html).split('class="title-card"').slice(1, 11)
  const results = []
  for (const p of parts) {
    const t = p.match(/class="title-name"[^>]*>([^<]+)</)
    if (!t) continue
    const title = t[1].trim()
    const u = p.match(/href="(https:\/\/anime3rb\.com\/titles\/[^"]+)"/)
    const url = u ? u[1].trim() : ''
    const i = p.match(/src="(https:\/\/images\.anime3rb\.com\/[^"]+)"/)
    const poster = i ? i[1].trim() : DEFAULT_IMAGE
    const r = p.match(/التقييم\s*<\/span>\s*([0-9.]+)/)
    const rating = r ? r[1].trim() : 'غير متوفر'
    if (url) results.push({ title, url, poster, rating })
  }
  return results
}

async function getTitleEpisodes(titleUrl) {
  const html = await fetchPage(titleUrl)
  const eps = []
  const seen = new Set()
  for (const mm of String(html).matchAll(/"@type"\s*:\s*"Episode"[\s\S]{0,220}?"name"\s*:\s*"([^"]*)"[\s\S]{0,160}?"url"\s*:\s*"([^"]*episode[^"]*)"/g)) {
    const url = mm[2].replace(/\\\//g, '/')
    const label = mm[1].replace(/\\u([\da-f]{4})/gi, (_, c) => String.fromCharCode(parseInt(c, 16))).replace(/\\"/g, '"').trim()
    if (!seen.has(url)) { seen.add(url); eps.push({ url, label: label || `حلقة ${eps.length + 1}` }) }
  }
  const matches = [...String(html).matchAll(/href="(https:\/\/anime3rb\.com\/episode\/[^"]+)"[^>]*>([\s\S]{0,200}?)<\/a>/g)]
  for (const mm of matches) {
    const url = mm[1].trim()
    if (seen.has(url)) continue
    seen.add(url)
    const label = mm[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || `حلقة ${eps.length + 1}`
    eps.push({ url, label })
  }
  return eps
}

async function getEpisodeData(epUrl) {
  const html = await fetchPage(epUrl)
  const decoded = String(html).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\\\//g, '/')
  const t = decoded.match(/<h1[^>]*>([^<]+)<\/h1>/i) || decoded.match(/<title[^>]*>([^<]+)<\/title>/i)
  const epTitle = t ? t[1].replace(/- Anime3rb/gi, '').trim() : 'حلقة الأنمي'

  const streams = []
  const m = decoded.match(/"video_url"\s*:\s*"(https?:\/\/[^"\\]+)"/i)
  if (m) {
    const playerUrl = m[1].trim()
    try {
      const pRes = await axios.get(playerUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': BASE_URL + '/' },
        timeout: 20000
      })
      const playerHtml = String(pRes.data).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\\\//g, '/')
      const sMatch = playerHtml.match(/var video_sources\s*=\s*(\[(?!\])[\s\S]*?\]);/)
      if (sMatch) {
        const raw = JSON.parse(sMatch[1])
        for (const item of raw) {
          if (!item.src) continue
          const q = String(item.label || '720p')
          const rank = /1080/.test(q) ? 1080 : /720/.test(q) ? 720 : /480/.test(q) ? 480 : /360/.test(q) ? 360 : 0
          streams.push({ quality: q, url: item.src, referer: playerUrl, rank })
        }
        // الأصغر أولاً عشان نختار اللي يدخل في حدود واتساب
        streams.sort((a, b) => a.rank - b.rank)
      }
    } catch (e) { console.error('[an3rb-player]', e.message) }
  }

  const downloads = []
  const dm = [...String(html).matchAll(/href="(https:\/\/anime3rb\.com\/download\/[^"]+)"/g)]
  for (const d of dm) {
    const chunk = String(html).slice(Math.max(0, d.index - 400), Math.min(String(html).length, d.index + 400))
    const q = chunk.match(/\[(\d+p(?: [A-Z]+)?)\]/)
    const s = chunk.match(/\[([\d.]+\s*(?:ميغابايت|ميجابايت|MB))\]/)
    downloads.push({ quality: q ? q[1] : 'عادية', size: s ? s[1] : '', url: d[1] })
  }

  return {
    title: epTitle,
    epUrl,
    streams,
    downloads: Object.values(Object.fromEntries(downloads.map(d => [d.url, d])))
  }
}

// ================== القوائم ==================
async function sendList(conn, m, caption, title, rows, thumbUrl = DEFAULT_IMAGE) {
  let media = null
  try { media = await prepareWAMessageMedia({ image: { url: thumbUrl } }, { upload: conn.waUploadToServer }) } catch (e) {}
  try {
    const content = {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text: caption },
            footer: { text: 'Anime3rb Bot' },
            header: media ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { hasMediaAttachment: false, title },
            nativeFlowMessage: {
              buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [{ title, rows }] }) }]
            }
          }
        }
      }
    }
    const msg = generateWAMessageFromContent(m.chat, content, { userJid: conn.user.jid, quoted: m })
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch (e) {
    let txt = caption + '\n\n'
    rows.forEach(r => { txt += `${r.header}\n${r.title}\n\n` })
    await conn.sendMessage(m.chat, { text: txt }, { quoted: m })
  }
}

// ================== التنزيل والإرسال ==================
const VIDEO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
  Accept: '*/*'
}

function isMp4Sig(buf) {
  const sig = (buf?.subarray(0, 32) || Buffer.alloc(0)).toString('ascii')
  return sig.includes('ftyp') && !/^\s*<(?:!doctype|html)/i.test(sig)
}

function downloadWithCurl(url, referer, filePath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-L', '--fail', '--silent', '--show-error',
      '--retry', '3', '--retry-all-errors', '--retry-delay', '2',
      '--connect-timeout', '25', '--max-time', String(Math.ceil(DL_TIMEOUT / 1000)),
      '-A', VIDEO_HEADERS['User-Agent'], '-e', referer || BASE_URL + '/',
      '-o', filePath, url
    ]
    const p = spawn('curl', args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let err = ''
    p.stderr.on('data', c => { err += c.toString() })
    p.on('error', e => reject(new Error(`curl غير متاح: ${e.message}`)))
    p.on('close', code => {
      if (code !== 0) return reject(new Error(`curl فشل (${code}): ${err.trim().slice(-300)}`))
      try {
        const head = fs.readFileSync(filePath).subarray(0, 32)
        const size = fs.statSync(filePath).size
        if (!isMp4Sig(head) || !size) throw new Error('curl لم يُرجع ملف MP4 صالحًا')
        resolve(size)
      } catch (e) { reject(e) }
    })
  })
}

// حجم الملف من غير تنزيل
async function probeSize(url, referer) {
  try {
    const r = await axios.get(url, {
      headers: { ...VIDEO_HEADERS, Referer: referer, Range: 'bytes=0-1' },
      responseType: 'arraybuffer',
      timeout: 20000,
      maxContentLength: 4096,
      validateStatus: () => true
    })
    const cr = String(r.headers?.['content-range'] || '')
    if (cr.includes('/')) {
      const total = Number(cr.split('/')[1])
      if (Number.isFinite(total) && total > 0) return total
    }
    const cl = Number(r.headers?.['content-length'] || 0)
    return cl > 2 ? cl : null
  } catch { return null }
}

// تنزيل على القرص (مش في الرام) + التحقق إنه MP4 فعلاً
async function downloadToFile(url, referer, filePath) {
  let res
  try {
    res = await axios.get(url, {
      responseType: 'stream',
      timeout: DL_TIMEOUT,
      maxRedirects: 10,
      maxContentLength: WA_DOC_MAX + 64 * 1024 * 1024,
      maxBodyLength: WA_DOC_MAX + 64 * 1024 * 1024,
      validateStatus: () => true,
      headers: { ...VIDEO_HEADERS, Referer: referer }
    })
  } catch (axiosError) {
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath) } catch {}
    return downloadWithCurl(url, referer, filePath)
  }
  const type = String(res.headers?.['content-type'] || '').toLowerCase()
  if (res.status !== 200 && res.status !== 206) {
    res.data?.destroy?.()
    throw new Error(`HTTP ${res.status} (${type || 'unknown'})`)
  }
  if (type.includes('text/html')) {
    res.data?.destroy?.()
    throw new Error('الرابط رجّع صفحة HTML مش فيديو (الرابط انتهت صلاحيته)')
  }
  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(filePath)
    let head = Buffer.alloc(0)
    res.data.on('data', c => { if (head.length < 32) head = Buffer.concat([head, c.subarray(0, 32 - head.length)]) })
    res.data.on('error', reject)
    out.on('error', reject)
    out.on('finish', () => {
      if (!isMp4Sig(head)) return reject(new Error('الملف مش MP4 صالح'))
      resolve()
    })
    res.data.pipe(out)
  })
  const size = fs.statSync(filePath).size
  if (!size) throw new Error('الملف نزل فاضي')
  return size
}

// ضغط بـ ffmpeg لو الملف أكبر من حد المستند
function compressTo(input, output, targetBytes) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y', '-i', input,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30',
      '-maxrate', '700k', '-bufsize', '1400k',
      '-c:a', 'aac', '-b:a', '64k',
      '-movflags', '+faststart',
      output
    ]
    const p = spawn('ffmpeg', args, { stdio: 'ignore' })
    p.on('error', e => reject(new Error('ffmpeg مش متاح: ' + e.message)))
    p.on('close', code => {
      if (code !== 0) return reject(new Error('ffmpeg فشل بالكود ' + code))
      try {
        const s = fs.statSync(output).size
        if (s > targetBytes) return reject(new Error('الملف فضل كبير بعد الضغط: ' + mb(s)))
        resolve(s)
      } catch (e) { reject(e) }
    })
  })
}

function playableStreams(data) {
  const direct = (data?.streams || []).filter(s => s?.url).map(s => ({
    ...s,
    url: String(s.url).replace(/&amp;/g, '&'),
    referer: s.referer || data.epUrl,
    rank: Number(s.rank || String(s.quality || '').replace(/[^0-9]/g, '')) || 0
  }))
  if (direct.length) return direct

  // Anime3rb sometimes returns download links but the player list is empty.
  return (data?.downloads || []).filter(d => d?.url).map(d => ({
    quality: d.quality || 'عادية',
    url: String(d.url).replace(/&amp;/g, '&'),
    referer: data.epUrl,
    rank: Number(String(d.quality || '').match(/(\d{3,4})/)?.[1] || 0)
  })).sort((a, b) => a.rank - b.rank)
}

function pickStream(data, wanted) {
  const items = playableStreams(data)
  if (!items.length) return null
  if (!wanted) return items[0]
  return items.find(s => String(s.quality) === String(wanted)) || items[0]
}

async function sendSelectedMedia(conn, m, data, target) {
  const tmp = path.join(os.tmpdir(), `an3rb-${crypto.randomUUID()}.mp4`)
  let filePath = null
  try {
    if (!target || !target.url) {
      // Refresh the episode once. This fixes expired sessions and responses
      // where the player array is empty but download links still exist.
      if (data?.epUrl) {
        try {
          const fresh = await getEpisodeData(data.epUrl)
          const refreshed = pickStream(fresh, target?.quality)
          if (refreshed) {
            data = fresh
            target = refreshed
          }
        } catch (refreshError) {
          console.error('[an3rb-refresh]', refreshError.message)
        }
      }
      if (!target?.url) {
        await conn.sendMessage(m.chat, { text: box(L('لم يتم العثور على ملف فيديو صالح لهذه الحلقة', '⚠️'), Q('لم تُرجع الصفحة رابط فيديو أو رابط تحميل صالح')) }, { quoted: m })
        return false
      }
    }

    let size = await probeSize(target.url, target.referer || data.epUrl)
    let chosen = target

    // لو أكبر من حد المستند، جرّب جودة أقل
    if (size && size > WA_DOC_MAX) {
      const smaller = (data.streams || []).filter(s => s.url && s.rank < (target.rank ?? 9999))
      for (const s of smaller) {
        const sz = await probeSize(s.url, s.referer)
        if (sz && sz <= WA_DOC_MAX) { chosen = s; size = sz; break }
      }
    }

    try {
      const got = await downloadToFile(chosen.url, chosen.referer || data.epUrl, tmp)
      size = got
      filePath = tmp
    } catch (e) {
      // الرابط انتهت صلاحيته -> نجيبه من جديد ونعيد المحاولة مرة واحدة
      if (!data.epUrl) throw e
      const fresh = await getEpisodeData(data.epUrl)
      const again = pickStream(fresh, chosen.quality)
      if (!again) throw e
      const got = await downloadToFile(again.url, again.referer || fresh.epUrl, tmp)
      size = got
      filePath = tmp
      data = fresh
    }

    // لو لسه أكبر من 95MB، اضغطه
    if (size > WA_DOC_MAX) {
      const out = path.join(os.tmpdir(), `an3rb-c-${crypto.randomUUID()}.mp4`)
      await compressTo(filePath, out, WA_DOC_MAX)
      fs.unlinkSync(filePath)
      filePath = out
      size = fs.statSync(out).size
    }

    const media = fs.readFileSync(filePath)
    const asVideo = size <= WA_VIDEO_MAX
    const cap = box(
      L(data.title),
      KV('الجودة', chosen.quality || 'عادية'),
      KV('الحجم', mb(size)),
      Q(asVideo ? 'جاري الإرسال في الشات...' : 'بيتبعت كملف لأن حجمه أكبر من حد الفيديو في واتساب')
    )

    if (asVideo) {
      await conn.sendMessage(m.chat, { video: media, caption: cap, mimetype: 'video/mp4' }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, {
        document: media,
        mimetype: 'video/mp4',
        fileName: `${(data.title || 'episode').replace(/[\\/:*?"<>|]/g, '_')}.mp4`,
        caption: cap
      }, { quoted: m })
    }
    return true
  } finally {
    if (filePath && fs.existsSync(filePath)) { try { fs.unlinkSync(filePath) } catch {} }
  }
}

async function sendEpisode(conn, m, data) {
  return sendSelectedMedia(conn, m, data, pickStream(data))
}

async function sendQualityMenu(conn, m, data, usedPrefix) {
  const items = (data.streams || []).filter(item => item?.url)
  if (!items.length) return sendEpisode(conn, m, data)
  setSession(m.sender, { type: 'quality', anime: data.title, data, results: items })
  const rows = items.map((item, i) => ({
    header: `🎞️ ${item.quality || `جودة ${i + 1}`}`,
    title: 'إرسال داخل الشات',
    description: 'فيديو MP4',
    id: `${usedPrefix}اختيار_جودة ${i}`,
    rowId: `${usedPrefix}اختيار_جودة ${i}`
  }))
  return sendList(conn, m, box(L('اختر الجودة'), KV('الحلقة', data.title), Q('سيتم إرسال الفيديو داخل الشات')), 'الجودات المتاحة', rows)
}

let handler = async (m, { conn, text = '', usedPrefix = '.', command, isOwner }) => {
  const cmd = (command || '').toLowerCase().trim()
  const args = (text || '').trim().split(/\s+/).filter(Boolean)
  const raw = (text || '').trim()

  if (cmd === 'انمي' || cmd === 'anime') {
    if (!raw) {
      return m.reply(box(
        L('اكــتب اســم الأنمي', '⚠️'),
        KV('مثال', `${usedPrefix}انمي solo leveling`),
        Q('سيظهر لك زر لاختيار الأنمي ثم الحلقة')
      ))
    }
    const now = Date.now()
    if (now - (lastUse.get(m.sender) || 0) < COOLDOWN && !isOwner) {
      return m.reply(box(L('انتــظر قليلاً', '⏳')))
    }
    lastUse.set(m.sender, now)
    try { await m.react('⏳') } catch {}
    try {
      const results = await searchAnime(raw)
      if (!results.length) {
        try { await m.react('❌') } catch {}
        return m.reply(box(L('لا توجد نتائج', '⚠️'), KV('البحث', raw)))
      }
      setSession(m.sender, { type: 'anime', results })
      const rows = results.map((r, i) => ({
        header: `[${i + 1}] ${r.title}`,
        title: `⭐ ${r.rating}`,
        id: `${usedPrefix}اختيار_انمي ${i}`,
        rowId: `${usedPrefix}اختيار_انمي ${i}`,
        description: `[${i + 1}] ${r.title}`
      }))
      await sendList(conn, m, box(L('نتــائج البحــث'), KV('البحث', raw), KV('العدد', results.length)), 'اختر أنمي', rows, results[0].poster)
      try { await m.react('✅') } catch {}
    } catch (e) {
      console.error(e)
      try { await m.react('❌') } catch {}
      m.reply(box(L('تعذر البحث', '❌'), Q(e.message)))
    }
    return
  }

  if (cmd === 'اختيار_انمي' || cmd === 'choose_anime') {
    const s = getSession(m.sender)
    if (!s || !s.results) return m.reply(box(L('انتهت الجلسة، ابحث من جديد', '⚠️')))
    const chosen = s.results[parseInt(args[0], 10)]
    if (!chosen) return m.reply(box(L('اختيار غير صالح', '❌')))
    try { await m.react('⏳') } catch {}
    try {
      const eps = await getTitleEpisodes(chosen.url)
      if (!eps.length) {
        try { await m.react('❌') } catch {}
        return m.reply(box(L('لم يتم العثور على حلقات', '⚠️'), Q(chosen.url)))
      }
      setSession(m.sender, { type: 'eps', anime: chosen.title, results: eps.slice(0, 50) })
      const rows = eps.slice(0, 50).map((e, i) => ({
        header: e.label,
        title: `رقم ${i + 1}`,
        id: `${usedPrefix}اختيار_حلقة ${i}`,
        rowId: `${usedPrefix}اختيار_حلقة ${i}`,
        description: e.label
      }))
      await sendList(conn, m, box(L('اختــر الحلقــة'), KV('الأنمي', chosen.title)), 'الحلقات', rows, chosen.poster)
      try { await m.react('✅') } catch {}
    } catch (e) {
      console.error(e)
      try { await m.react('❌') } catch {}
      m.reply(box(L('خطأ في جلب الحلقات', '❌'), Q(e.message)))
    }
    return
  }

  if (cmd === 'اختيار_حلقة' || cmd === 'choose_ep') {
    const s = getSession(m.sender)
    if (!s || !s.results) return m.reply(box(L('انتهت الجلسة', '⚠️')))
    const ep = s.results[parseInt(args[0], 10)]
    if (!ep) return m.reply(box(L('رقم غير صالح', '❌')))
    try { await m.react('⏳') } catch {}
    try {
      const data = await getEpisodeData(ep.url)
      await sendQualityMenu(conn, m, data, usedPrefix)
      try { await m.react('✅') } catch {}
    } catch (e) {
      console.error(e)
      try { await m.react('❌') } catch {}
      m.reply(box(L('حدث خطأ في الحلقة', '❌'), Q(e.message)))
    }
    return
  }

  if (cmd === 'اختيار_جودة' || cmd === 'choose_quality') {
    const s = getSession(m.sender)
    if (!s || s.type !== 'quality' || !s.results) return m.reply(box(L('انتهت جلسة الجودة، اختر الحلقة من جديد', '⚠️')))
    const selected = s.results[parseInt(args[0], 10)]
    if (!selected) return m.reply(box(L('الجودة غير صالحة', '❌')))
    try { await m.react('⏳') } catch {}
    try {
      const ok = await sendSelectedMedia(conn, m, s.data, selected)
      try { await m.react(ok ? '✅' : '❌') } catch {}
    } catch (e) {
      console.error(e)
      try { await m.react('❌') } catch {}
      return m.reply(box(L('فشل إرسال الملف', '❌'), Q(e.message)))
    }
    return
  }

  if (cmd === 'حلقة' || cmd === 'حلقه' || cmd === 'ep') {
    if (!raw) return m.reply(box(L('أرسل رابط الحلقة', '⚠️'), KV('مثال', `${usedPrefix}حلقة https://anime3rb.com/episode/...`)))
    const match = raw.match(/https?:\/\/anime3rb\.com\/episode\/[^\s]+/i)
    const epUrl = match ? match[0] : raw
    try { await m.react('⏳') } catch {}
    try {
      const data = await getEpisodeData(epUrl)
      await sendQualityMenu(conn, m, data, usedPrefix)
      try { await m.react('✅') } catch {}
    } catch (e) {
      console.error(e)
      try { await m.react('❌') } catch {}
      m.reply(box(L('حدث خطأ في جلب الحلقة', '❌'), Q(e.message)))
    }
    return
  }
}

handler.help = ['انمي <اسم>', 'حلقة <رابط>', 'اختيار_انمي <رقم>', 'اختيار_حلقة <رقم>', 'اختيار_جودة <رقم>']
handler.tags = ['anime']
handler.command = ['انمي', 'أنمي', 'anime', 'anime3rb', 'حلقة', 'حلقه', 'ep', 'اختيار_انمي', 'اختيار_حلقة', 'اختيار_جودة', 'choose_anime', 'choose_ep', 'choose_quality']
handler.limit = 2

export default handler

// تصدير للاختبار فقط
export { probeSize, downloadToFile, compressTo, pickStream, getEpisodeData, searchAnime, getTitleEpisodes, WA_VIDEO_MAX, WA_DOC_MAX, mb }