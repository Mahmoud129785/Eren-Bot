// plugins/توليد-فيديو2.js — .توليد-فيديو2 (aivideo2): توليد فيديو من نص حتى 12 ثانية
import crypto from 'node:crypto'
import { frame, line, quote, title } from './_eren.js'
import { sendInteractive, singleSelect } from './helpers/interactive.js'

// ── واجهة توليد الفيديو على موقع Johan — الملف ده بيتكلم معاها لوحده ──
const VIDEO_API = process.env.EREN_VIDEO_API || 'https://api.vexeldev.bond/api/ai-tools/video'
const VIDEO_ENGINE = '2'
const DURATIONS = [5, 6, 7, 8, 9, 10, 11, 12]
const DEFAULT_DURATION = 5

const clampDuration = (wanted) => {
  const n = Number(wanted)
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DURATION
  return DURATIONS.reduce((best, v) => (Math.abs(v - n) < Math.abs(best - n) ? v : best), DURATIONS[0])
}

// طلب واحد = فيديو واحد. بيرجع Buffer للفيديو أو بيرمي رسالة الخطأ من الراوت.
async function generateVideo(prompt, { duration, imageUrl } = {}) {
  const body = { prompt, engine: VIDEO_ENGINE, duration }
  if (imageUrl) body.image = imageUrl
  const res = await fetch(VIDEO_API, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'video/mp4, application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(300000),
  })
  const type = String(res.headers.get('content-type') || '')
  if (!res.ok || !/^video\//i.test(type)) {
    let why = ''
    try { const j = await res.json(); why = (j && (j.error || j.message)) || '' } catch { /* مش JSON */ }
    throw new Error(why || `فشل توليد الفيديو (HTTP ${res.status})`)
  }
  const buffer = Buffer.from(await res.arrayBuffer())
  if (!buffer.length) throw new Error('الفيديو رجع فاضي')
  return { buffer, duration, bytes: buffer.length }
}

const TTL = 15 * 60 * 1000
const picks = new Map()

const newCode = () => crypto.randomBytes(3).toString('hex')
const prune = () => { const now = Date.now(); for (const [k, v] of picks) if (now - v.at > TTL) picks.delete(k) }

export function durationRows(command, code, durations = DURATIONS) {
  return [{ title: 'اختار المدة', rows: durations.map((d) => ({ title: `${d} ثانية`, description: '', id: `.${command} مدة=${d} #${code}` })) }]
}

export function parseInput(raw) {
  let rest = String(raw || '')
  const out = {}
  rest = rest.replace(/#([0-9a-f]{6})\b/i, (_, v) => { out.code = v.toLowerCase(); return '' })
  rest = rest.replace(/(?:مدة|duration)\s*=\s*(\d{1,2})/i, (_, v) => { out.duration = Number(v); return '' })
  rest = rest.replace(/(?:موديل|model)\s*=\s*(\S+)/i, (_, v) => { out.model = v.toLowerCase(); return '' })
  out.prompt = rest.replace(/\s+/g, ' ').trim()
  return out
}

export function resolvePick(code) {
  if (!code) return null
  const hit = picks.get(code)
  if (!hit || Date.now() - hit.at > TTL) return null
  return hit
}

const handler = async (m, { conn, text = '', command = 'توليد-فيديو2', usedPrefix = '.' }) => {
  const input = parseInput(text)
  const stored = resolvePick(input.code)
  const prompt = input.prompt || (stored && stored.prompt) || ''

  if (!prompt) {
    return conn.sendMessage(m.chat, {
      text: frame([
        title('توليد فيديو'),
        line('اكتب وصف الفيديو'),
        quote(`${usedPrefix}${command} مدينة مستقبلية وقت الليل`),
        line('بعد الوصف هتختار المدة من الأزرار'),
        line(`أو اكتب: ${usedPrefix}${command} مدة=12 <الوصف>`),
      ]),
    }, { quoted: m })
  }

  if (!input.duration) {
    prune()
    const code = newCode()
    picks.set(code, { prompt, at: Date.now() })
    await sendInteractive(conn, m.chat, {
      text: frame([title('توليد فيديو'), line(prompt.slice(0, 120)), line('اختار مدة الفيديو')]),
      select: singleSelect('المدة', durationRows(command, code)),
      quoted: m,
    })
    return true
  }

  const dur = clampDuration(input.duration)
  await conn.sendMessage(m.chat, { react: { text: '\u{1FABD}', key: m.key } }).catch(() => {})
  try {
    const r = await generateVideo(prompt, { duration: dur })
    await conn.sendMessage(m.chat, {
      video: r.buffer,
      mimetype: 'video/mp4',
      caption: frame([title('الفيديو جاهز'), line(prompt.slice(0, 120)), line(`المدة: ${dur} ثانية`), line(`الحجم: ${(r.buffer.length / 1048576).toFixed(2)} ميجا`)]),
    }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(m.chat, { text: frame([title('توليد فيديو'), line('حصلت مشكلة وأنا بجهز الفيديو، جرب تاني')]) }, { quoted: m })
  }
  return true
}

handler.command = /^(توليد-فيديو2|aivideo2)$/i
handler.help = ['توليد-فيديو2 <الوصف>']
handler.tags = ['section12']
handler.section = 12
export default handler
