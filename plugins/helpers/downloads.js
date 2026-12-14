// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('../../core/eren-follow.js').then((m) => m.followSoon('core/eren-dl.js')).catch(() => {}) } catch {}
// core/eren-dl.js - every platform command: a link downloads, a name searches.
import axios from 'axios'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

export const BASE = 'https://api.vexeldev.bond'
const state = new Map()
export function clean(str) {
  const out = []
  for (const ch of String(str == null ? '' : str)) {
    const cp = ch.codePointAt(0)
    if (cp >= 0xD800 && cp <= 0xDFFF) continue
    if (cp === 0xFFFD) continue
    out.push(ch)
  }
  return out.join('').trim()
}

export const SEARCHABLE = ['youtube','ytmusic','tiktok','instagram','x','capcut','dailymotion','pinterest','spotify','soundcloud','bandcamp','twitch','bluesky']

export function pickUrl(text) {
  const raw = String(text || '').trim()
  return (raw.match(/https?:\/\/[^\s]+/i) || [])[0] || ''
}

function mediaOf(d) {
  if (!d) return null
  const pick = (u, type) => (typeof u === 'string' && /^https?:/i.test(u) ? { url: u, type: type || 'video' } : null)
  const isMediaLike = (u) => typeof u === 'string' && /^https?:/i.test(u) && (/\.(mp4|m4v|webm|mov|mp3|m4a|jpe?g|png|webp)(\?|$)/i.test(u) || /video\/tos|videoplayback|googlevideo|yt-dl|tunnel\?id=/i.test(u))
  const score = (q) => parseInt(String(q.quality || q.label || '0').replace(/\D/g, ''), 10) || 0

  // fields the API hands over as media: trust them, no pattern test
  if (Array.isArray(d.qualities) && d.qualities.length) {
    const vids = d.qualities.filter((q) => q && q.url && String(q.kind || 'video').toLowerCase() === 'video')
    if (vids.length) {
      const sorted = vids.slice().sort((a, b) => score(b) - score(a))
      const chosen = sorted.find((q) => score(q) <= 1080) || sorted[0]
      const out = pick(chosen.url, 'video')
      if (out) { out.fileName = chosen.filename || ''; out.format = chosen.format || 'mp4'; out.expiresAt = chosen.expiresAt || null; return out }
    }
    const auds = d.qualities.filter((q) => q && q.url && String(q.kind || '').toLowerCase() === 'audio')
    if (auds.length) { const a = pick(auds[0].url, 'audio'); if (a) { a.fileName = auds[0].filename || ''; return a } }
  }
  if (d.download && typeof d.download === 'object') {
    const x = pick(d.download.direct) || pick(d.download.url)
    if (x) { x.fileName = d.download.filename || ''; return x }
  }
  if (typeof d.download === 'string') { const x = pick(d.download); if (x) return x }
  if (d.video && typeof d.video === 'object') {
    const x = pick(d.video.hd) || pick(d.video.sd)
    if (x) return x
  }
  if (Array.isArray(d.formats)) {
    const vids = d.formats.filter((f) => f && f.url && String(f.kind || 'video').toLowerCase() === 'video')
    const best = vids.sort((a, b) => (b.height || 0) - (a.height || 0))[0]
    if (best) return pick(best.url, 'video')
    const aud = d.formats.filter((f) => f && f.url).sort((x, y) => (y.bitrate || 0) - (x.bitrate || 0))[0]
    if (aud) return pick(aud.url, 'audio')
  }
  // only now guess, and only if it looks like media
  for (const k of ['hd', 'sd', 'media', 'file']) { const x = pick(d[k]); if (x) return x }
  if (isMediaLike(d.url)) return pick(d.url)
  if (Array.isArray(d.results) && d.results.length) {
    const r = d.results[0] || {}
    for (const k of ['video', 'download', 'url']) if (isMediaLike(r[k])) return pick(r[k])
  }
  return null
}


async function sheet(conn, m, rows, title, box) {
  const msg = { viewOnceMessage: { message: { interactiveMessage: {
    body: { text: box(['*\u2317\u2571' + title + '*']) },
    footer: { text: 'MADE BY Johan' },
    header: { title: '\u2317\u2571\u0627\u062e\u062a\u0627\u0631 \u0645\u0646 \u0627\u0644\u0642\u0627\u064a\u0645\u0629', subtitle: '', hasMediaAttachment: false },
    nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: '\u2317\u2571\u0627\u0644\u0646\u062a\u0627\u064a\u062c', sections: [{ title: '\u2317\u2571\u0646\u062a\u0627\u064a\u062c \u0627\u0644\u0628\u062d\u062b', rows }] }) }] }
  } } } }
  const opts = {}
  if (conn && conn.user && conn.user.jid) opts.userJid = conn.user.jid
  if (m && m.key && m.key.id) opts.quoted = m
  const built = generateWAMessageFromContent(m.chat, msg, opts)
  await conn.relayMessage(m.chat, built.message, { messageId: built.key.id })
}


const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'

export async function fetchBytes(url) {
  const r = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 180000,
    maxRedirects: 10,
    maxContentLength: 400 * 1024 * 1024,
    headers: { 'User-Agent': UA, Accept: '*/*', 'Accept-Language': 'en-US,en;q=0.9', Referer: 'https://www.google.com/' },
    validateStatus: (st) => st >= 200 && st < 400
  })
  return Buffer.from(r.data)
}

export async function apiBytes(route, link) {
  const r = await axios.get(BASE + route, {
    params: { url: link, download: 1 },
    responseType: 'arraybuffer',
    timeout: 240000,
    maxContentLength: 400 * 1024 * 1024,
    headers: { 'User-Agent': UA, Accept: '*/*' },
    validateStatus: (st) => st >= 200 && st < 400
  })
  return Buffer.from(r.data)
}

export function sniff(buf) {
  if (!buf || buf.length < 12) return null
  const b = buf
  const ascii = (o, n) => b.slice(o, o + n).toString('latin1')
  if (ascii(4, 4) === 'ftyp') return { mime: 'video/mp4', ext: 'mp4', kind: 'video' }
  if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return { mime: 'video/webm', ext: 'webm', kind: 'video' }
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return { mime: 'image/jpeg', ext: 'jpg', kind: 'image' }
  if (b[0] === 0x89 && ascii(1, 3) === 'PNG') return { mime: 'image/png', ext: 'png', kind: 'image' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return { mime: 'image/webp', ext: 'webp', kind: 'image' }
  if (ascii(0, 3) === 'ID3' || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0)) return { mime: 'audio/mpeg', ext: 'mp3', kind: 'audio' }
  if (ascii(4, 4) === 'moov' || ascii(4, 4) === 'mdat' || ascii(4, 4) === 'wide') return { mime: 'video/mp4', ext: 'mp4', kind: 'video' }
  const head = ascii(0, 200).trim().toLowerCase()
  if (head.startsWith('<!doctype') || head.startsWith('<html') || head.startsWith('{')) return { mime: 'text/html', ext: 'bin', kind: 'notmedia' }
  return null
}

async function deliver(conn, m, box, buf, info, title, label) {
  const name = (title || label || 'file').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.' + info.ext
  const caption = box(['*\u2317\u2571' + (title || label) + '*'])
  try {
    if (info.kind === 'video') return await conn.sendMessage(m.chat, { video: buf, mimetype: info.mime, fileName: name, caption }, { quoted: m })
    if (info.kind === 'audio') return await conn.sendMessage(m.chat, { audio: buf, mimetype: info.mime, fileName: name }, { quoted: m })
    if (info.kind === 'image') return await conn.sendMessage(m.chat, { image: buf, mimetype: info.mime, caption }, { quoted: m })
  } catch (e) {
    return conn.sendMessage(m.chat, { document: buf, mimetype: info.mime, fileName: name, caption: box(['*\u2317\u2571' + (title || label) + '*', '*\u2317\u2571\u0645\u0644\u0641 \u0645\u0644\u062d\u0642*']) }, { quoted: m })
  }
  return conn.sendMessage(m.chat, { document: buf, mimetype: info.mime, fileName: name }, { quoted: m })
}

async function send(conn, m, box, d, label, route, link) {
  const media = mediaOf(d)
  const title = d.title || (d.video && d.video.title) || ''
  const candidate = media && media.url ? media.url : (typeof d.url === 'string' ? d.url : (typeof d.download === 'string' ? d.download : ''))
  if (!candidate) {
    return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571' + (title || label) + '*', '*\u2317\u2571\u0645\u0641\u064a\u0640\u0640\u0634 \u0645\u0644\u0641 \u0645\u0628\u0627\u0634\u0640\u0640\u0631*']) }, { quoted: m })
  }
  let buf = null
  try { buf = await fetchBytes(candidate) } catch (e) { buf = null }
  let info = buf ? sniff(buf) : null
  if ((!buf || !info || info.kind === 'notmedia') && route && link) {
    try {
      const alt = await apiBytes(route, link)
      const altInfo = sniff(alt)
      if (alt && altInfo && altInfo.kind !== 'notmedia') { buf = alt; info = altInfo }
      else if (!buf) buf = alt
    } catch (e) { if (!buf) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0642\u062f\u0631\u062a\u0634 \u0627\u062c\u064a\u0628 \u0627\u0644\u0645\u0644\u0641*', '*\u2317\u2571' + String(e.message || e).slice(0, 140) + '*']) }, { quoted: m }) }
  }
  if (!buf) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0642\u062f\u0631\u062a\u0634 \u0627\u062c\u064a\u0628 \u0627\u0644\u0645\u0644\u0641*']) }, { quoted: m })
  if (!info) info = sniff(buf)
  if (!info || info.kind === 'notmedia') {
    return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0627\u0644\u0644\u064a\u0646\u0643 \u0645\u0634 \u0645\u0644\u0641 \u0645\u064a\u062f\u064a\u0627*', '*\u2317\u2571\u0627\u0644\u062d\u062c\u0645 : ' + Math.round(buf.length / 1024) + ' KB*', '> *' + candidate + '*']) }, { quoted: m })
  }
  return deliver(conn, m, box, buf, info, title, label)
}

export async function run(conn, m, { route, platform, text, label, box, cmd }) {
  const raw = String(text || '').trim()
  const link = pickUrl(raw)
  const st = state.get(m.chat) || {}
  const command = cmd || label

  // a number picks from the last search
  if (!link && /^\d+$/.test(raw) && st.results && st.results.length) {
    const pick = st.results[parseInt(raw, 10) - 1]
    if (!pick) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0627\u062e\u062a\u0627\u0631 \u0631\u0642\u0645 \u0645\u0646 \u0627\u0644\u0642\u0627\u064a\u0645\u0629*']) }, { quoted: m })
    state.delete(m.chat)
    const r = await axios.get(BASE + route, { params: { url: pick.url }, timeout: 120000 })
    const d = r.data || {}
    if (d.success === false) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0642\u062f\u0631\u062a\u0634*', '*\u2317\u2571' + String(d.error || 'error').slice(0, 250) + '*']) }, { quoted: m })
    return send(conn, m, box, d, label, route, pick.url)
  }

  if (!raw) {
    if (!SEARCHABLE.includes(platform)) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571' + label + ' \u0645\u0627\u064a\u062f\u0639\u0645\u0634 \u0627\u0644\u0628\u062d\u062b\u060c \u0627\u0628\u0639\u062a \u0627\u0644\u0644\u064a\u0646\u0643*']) }, { quoted: m })
    return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0627\u0628\u0639\u062a \u0644\u064a\u0646\u0643 \u0623\u0648 \u0627\u0633\u0645 \u0644\u0644\u0628\u062d\u062b \u0641\u064a ' + label + '*']) }, { quoted: m })
  }

  // a name searches
  if (!link) {
    if (!SEARCHABLE.includes(platform)) {
      return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571' + label + ' \u0645\u0627\u064a\u062f\u0639\u0645\u0634 \u0627\u0644\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0627\u064a \u0628\u064a \u0627\u064a*', '*\u2317\u2571\u0627\u0628\u0639\u062a \u0627\u0644\u0644\u064a\u0646\u0643 \u0645\u0628\u0627\u0634\u0631\u0629*']) }, { quoted: m })
    }
    const r = await axios.get(BASE + '/api/download/all', { params: { q: raw, platform }, timeout: 60000 })
    const d = r.data || {}
    if (d.success === false) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0642\u062f\u0631\u062a\u0634 \u0627\u0628\u062d\u062b*', '*\u2317\u2571' + String(d.error || 'error').slice(0, 250) + '*']) }, { quoted: m })
    const results = (d.results || []).filter((x) => x && x.url)
    if (!results.length) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0641\u064a\u0640\u0640\u0634 \u0646\u062a\u0627\u064a\u0640\u0640\u062c*']) }, { quoted: m })
    state.set(m.chat, { results })
    const rows = results.slice(0, 10).map((x, i) => ({
      header: '*\u2317\u2571' + (i + 1) + '*',
      title: clean(x.title || '').slice(0, 24) || ('\u0646\u062a\u064a\u062c\u0629 ' + (i + 1)),
      description: clean(x.uploader || '').slice(0, 30),
      id: '.' + (cmd || label) + ' ' + (i + 1)
    }))
    try { return await sheet(conn, m, rows, '\u0646\u062a\u0627\u064a\u062c \u0627\u0644\u0628\u062d\u062b : ' + results.length, box) }
    catch (e) {
      console.log('[sheet-fail]', e && e.message)
      const lines = ['*\u2317\u2571\u0646\u062a\u0627\u064a\u062c \u0627\u0644\u0628\u062d\u062b : ' + results.length + '*']
      results.slice(0, 10).forEach((x, i) => lines.push('*\u2317\u2571' + (i + 1) + ') ' + clean(x.title || '').slice(0, 50) + (x.uploader ? ' - ' + clean(x.uploader) : '') + '*'))
      lines.push('*\u2317\u2571\u0627\u062e\u062a\u0627\u0631 \u0628\u0627\u0644\u0631\u0642\u0645 \u0645\u0639 \u0646\u0641\u0633 \u0627\u0644\u0627\u0645\u0631*')
      return conn.sendMessage(m.chat, { text: box(lines) }, { quoted: m })
    }
  }

  // a link downloads
  const r = await axios.get(BASE + route, { params: { url: link }, timeout: 120000 })
  const d = r.data || {}
  if (d.success === false) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0642\u062f\u0631\u062a\u0634 \u0627\u062d\u0645\u0644*', '*\u2317\u2571' + String(d.error || 'error').slice(0, 250) + '*']) }, { quoted: m })
  return send(conn, m, box, d, label, route, link)
}
