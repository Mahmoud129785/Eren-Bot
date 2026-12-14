// plugins/توليد-فيديو1.js — .توليد-فيديو1 (aivideo): توليد فيديو من نص حتى 15 ثانية
// الاتصال كله على راوت موقعه، ومفيش أي اسم مصدر ظاهر للمستخدم.
import crypto from 'node:crypto'
import { frame, line, quote, title } from './_eren.js'
import { sendInteractive, singleSelect } from './helpers/interactive.js'

// ── واجهة توليد الفيديو على موقع Johan — الملف ده بيتكلم معاها لوحده ──
const VIDEO_API = process.env.EREN_VIDEO_API || 'https://api.vexeldev.bond/api/ai-tools/video'
const VIDEO_ENGINE = '1'
const DURATIONS = [5, 10, 15]
const DEFAULT_DURATION = 15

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
  rest = rest.replace(/(?:رابط|url)\s*=\s*(\S+)/i, (_, v) => { out.imageUrl = v; return '' })
  const inText = (rest.match(/https?:\/\/\S+/) || [])[0]
  if (inText && !out.imageUrl) { out.imageUrl = inText; rest = rest.replace(inText, '') }
  out.prompt = rest.replace(/\s+/g, ' ').trim()
  return out
}

export function resolvePick(code) {
  if (!code) return null
  const hit = picks.get(code)
  if (!hit || Date.now() - hit.at > TTL) return null
  return hit
}

const handler = async (m, { conn, text = '', command = 'توليد-فيديو1', usedPrefix = '.' }) => {
  const input = parseInput(text)
  const stored = resolvePick(input.code)
  const prompt = input.prompt || (stored && stored.prompt) || ''

  if (!prompt && !input.imageUrl) {
    return conn.sendMessage(m.chat, {
      text: frame([
        title('توليد فيديو'),
        line('اكتب وصف الفيديو'),
        quote(`${usedPrefix}${command} موجات على الشاطئ وقت الغروب`),
        line('بعد الوصف هتختار المدة من الأزرار'),
        line(`أو اكتب: ${usedPrefix}${command} مدة=15 <الوصف>`),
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
    const r = await generateVideo(prompt, { duration: dur, imageUrl: input.imageUrl })
    await conn.sendMessage(m.chat, {
      video: r.buffer,
      mimetype: 'video/mp4',
      caption: frame([title('الفيديو جاهز'), line(prompt.slice(0, 120)), line(`المدة: ${dur} ثانية`), line(`الحجم: ${(r.buffer.length / 1048576).toFixed(2)} ميجا`)]),
    }, { quoted: m })
  } catch (e) {
    const msg = String(e?.message || e)
    const why = /70002|hang limit/i.test(msg) ? 'فيه طلب فيديو شغال دلوقتي، جرب بعد دقيقة' : 'حصلت مشكلة وأنا بجهز الفيديو، جرب تاني'
    await conn.sendMessage(m.chat, { text: frame([title('توليد فيديو'), line(why)]) }, { quoted: m })
  }
  return true
}

handler.command = /^(توليد-فيديو1|aivideo)$/i
handler.help = ['توليد-فيديو1 <الوصف>']
handler.tags = ['section12']
handler.section = 12
export default handler
