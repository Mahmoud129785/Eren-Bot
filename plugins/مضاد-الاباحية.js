// plugins/مضاد-الاباحية.js — .تحقق-اباحي / مضاد الإباحية
// فحص محلي بموديل nsfwjs (بدون أي خدمة خارجية أو مفتاح).
// بيغطي: صورة، فيديو (بيستخرج فريمات)، وستيكر (بيتحول لصورة ثابتة الأول).
// كمضاد في الجروب: لو مفعّل من .تخصيص، ميديا غير المشرفين بتتفحص، والمخالف بيتمسح.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'

const run = promisify(execFile)
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t) => `\u200f*⌗╏${t}*`
const KV = (k, v) => `\u200f*⌗╏${k} : ${v}*`
const Q = (t) => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP, '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'].join('\n')

const BAD = new Set(['Porn', 'Hentai'])
const LIMIT = 0.6
const AR = { Porn: 'إباحي', Hentai: 'هنتاي', Sexy: 'مثير', Neutral: 'عادي', Drawing: 'رسم' }

let _tf = null
let _model = null
async function engine() {
  if (!_tf) _tf = await import('@tensorflow/tfjs-node')
  if (!_model) {
    const nsfw = await import('nsfwjs')
    _model = await nsfw.load()
  }
  return { tf: _tf, model: _model }
}

async function classify(buf) {
  const { tf, model } = await engine()
  const img = tf.node.decodeImage(buf, 3)
  try { return await model.classify(img) } finally { img.dispose() }
}

const isBad = (preds) => preds.some((p) => BAD.has(p.className) && p.probability > LIMIT)

/* ── تجهيز عينات من الميديا ── */
async function tmpFile(ext, buf) {
  const p = path.join(os.tmpdir(), 'eren-nsfw-' + crypto.randomBytes(6).toString('hex') + ext)
  await fs.writeFile(p, buf)
  return p
}
const clean = (...files) => Promise.all(files.map((f) => fs.unlink(f).catch(() => {})))

// ستيكر أو أي صيغة مش مباشرة: أول فريم كصورة ثابتة
async function stillFrame(src) {
  const out = src + '.jpg'
  await run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-frames:v', '1', '-q:v', '3', out], { timeout: 20000 })
  return { out, buf: await fs.readFile(out) }
}

// فيديو: 3 فريمات موزعة، أي واحد مخالف يكفي
async function videoSamples(src, seconds) {
  const spots = [0.2, Math.max(0.4, (Number(seconds) || 2) / 2), Math.max(0.6, (Number(seconds) || 2) - 0.3)]
  const out = []
  for (const ss of spots) {
    const o = `${src}.${ss}.jpg`
    try {
      await run('ffmpeg', ['-y', '-v', 'error', '-ss', String(ss), '-i', src, '-frames:v', '1', '-q:v', '3', o], { timeout: 20000 })
      out.push({ file: o, buf: await fs.readFile(o) })
    } catch { /* فريم فشل، الباقي بيكفي */ }
  }
  return out
}

function mediaKind(msg) {
  const mime = String((msg && (msg.mimetype || msg.msg?.mimetype)) || '')
  if (mime.startsWith('image/webp')) return 'sticker'
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  return null
}

// بيرجع { kind, samples: [{buf}], seconds } أو null
async function samplesOf(m) {
  const q = m.quoted ? m.quoted : m
  const kind = mediaKind(q)
  if (!kind || kind === 'audio') return null
  let buf
  try { buf = await q.download() } catch { return null }
  if (!buf || !buf.length) return null
  const seconds = Number(q.msg?.seconds || m.msg?.seconds || 0)

  if (kind === 'image') return { kind, samples: [{ buf }] }
  if (kind === 'sticker') {
    const src = await tmpFile('.webp', buf)
    try {
      const st = await stillFrame(src)
      try { return { kind, samples: [{ buf: st.buf }] } } finally { await clean(st.out) }
    } catch { return { kind, samples: null } } finally { await clean(src) }
  }
  const src = await tmpFile('.mp4', buf)
  try {
    const frames = await videoSamples(src, seconds)
    try { return { kind, samples: frames } } finally { await clean(...frames.map((f) => f.file)) }
  } finally { await clean(src) }
}

async function verdictOf(samples) {
  let worst = null
  for (const s of samples) {
    const preds = await classify(s.buf)
    if (isBad(preds)) return { bad: true, preds }
    if (!worst) worst = preds
  }
  return { bad: false, preds: worst || [] }
}

const report = (preds) => preds.map((p) => KV(AR[p.className] || p.className, `${(p.probability * 100).toFixed(1)}%`))
const KIND_AR = { image: 'صورة', video: 'فيديو', sticker: 'ستيكر' }

let handler = async (m, { conn, usedPrefix = '.' }) => {
  const kind = mediaKind(m.quoted || m)
  if (!kind || kind === 'audio') {
    return m.reply(box(L('مضــاد الإباحيــة'), Q(`ابعــت صورة أو فيديو أو ستيكر (أو ريبلــاي عليهم): ${usedPrefix}تحقق-اباحي`)))
  }
  const t0 = Date.now()
  const pack = await samplesOf(m)
  if (!pack) return m.reply(box(L('مضــاد الإباحيــة'), Q('مقدرتش أحمّل الملف، ابعته تاني')))
  if (!pack.samples || !pack.samples.length) return m.reply(box(L('مضــاد الإباحيــة'), Q('مقدرتش أقرأ الميديا دي')))
  let v
  try { v = await verdictOf(pack.samples) } catch { return m.reply(box(L('مضــاد الإباحيــة'), Q('حصلت مشكلة وأنا بفحص'))) }
  const took = Date.now() - t0
  await m.reply(box(L('نتيجــة الفحــص'), KV('النــوع', KIND_AR[pack.kind] || pack.kind), ...report(v.preds), KV('الحكــم', v.bad ? 'محتوى مخالف' : 'سليم'), KV('الوقــت', `${took}ms`)))
  if (v.bad) { try { await conn.sendMessage(m.chat, { delete: (m.quoted && m.quoted.key) || m.key }) } catch {} }
}

// لكل رسالة: ميديا غير المشرفين بتتفحص لما المضاد مفعّل في الجروب
handler.raw = async function (m, { conn, chat, isAdmin }) {
  try {
    if (!chat || !chat.antiPorn) return
    if (!m.isGroup || m.isBaileys || isAdmin) return
    const kind = mediaKind(m.quoted || m)
    if (!kind || kind === 'audio') return
    const t0 = Date.now()
    const pack = await samplesOf(m)
    if (!pack || !pack.samples || !pack.samples.length) return
    const v = await verdictOf(pack.samples)
    console.log(`[nsfw] ${pack.kind} frames=${pack.samples.length} ${Date.now() - t0}ms verdict=${v.bad ? 'bad' : 'clean'}`)
    if (!v.bad) return
    try { await conn.sendMessage(m.chat, { delete: m.key }) } catch {}
    await conn.reply(m.chat, box(L('مضــاد الإباحيــة'), Q(`محتــوى مخالــف (${KIND_AR[pack.kind] || pack.kind}) اتمســح`)))
  } catch {}
}

handler.help = ['تحقق-اباحي', 'مضاد-الاباحية']
handler.tags = ['group']
handler.command = /^(تحقق-اباحي|تحقق-الإباحية|مضاد-الاباحية|مضاد-الإباحية|nsfwc|checknsfw)$/i
export default handler
