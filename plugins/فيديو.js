// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
// plugins/فيديو.js
// ᥱꭇᥱᥒ - تحويل الملصق إلى فيديو (محلي بالكامل بـ ffmpeg، بدون أي API خارجي)
// MADE BY ᥱꭇᥱᥒ
import { safe } from './helpers/conversion.js'
import { execFile } from 'node:child_process'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOTER = `*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`

function wrap(body) {
  return `${SEP}
*⌗╏ 🪽 قـسـم الـتـحـويـل*
${SEP}
${body}
${SEP}
${FOOTER}`
}

function run(cmd, args, timeout = 60000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout, maxBuffer: 1024 * 1024 * 64 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(`${cmd}: ${String(stderr || err.message).split('\n').slice(-3).join(' ')}`))
      resolve(stdout)
    })
  })
}

async function probe(file) {
  try {
    const out = await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file])
    return JSON.parse(out)
  } catch {
    return null
  }
}

function pickSource(m) {
  const isStickerLike = (mime) => /webp|webm|sticker/i.test(mime || '')
  if (m.quoted && isStickerLike(m.quoted.mimetype)) return m.quoted
  if (isStickerLike(m.mimetype)) return m
  return null
}

let handler = async (m, { conn }) => {
  const src = pickSource(m)
  if (!src) {
    return m.reply(wrap(`*⌗╏ 🪽 رد عـلـى مـلـصـق (webp أو webm) لـتـحـويـلـه إلـى فـيـديـو*
*⌗╏ ✦ مـثـال: .فـيـديـو*`))
  }

  let dir = null
  try {
    await m.react('🪽').catch(() => { })
    const buffer = await src.download()
    if (!buffer || !buffer.length) throw new Error('الملصق مش قابل للتحميل')

    dir = await mkdtemp(path.join(tmpdir(), 'riva-sticker-'))
    const ext = /webm/.test(src.mimetype || '') ? 'webm' : 'webp'
    const inPath = path.join(dir, `in.${ext}`)
    const outPath = path.join(dir, 'out.mp4')
    await writeFile(inPath, buffer)

    const info = await probe(inPath)
    const streams = info?.streams || []
    const hasAudio = streams.some((s) => s.codec_type === 'audio')
    const videoStream = streams.find((s) => s.codec_type === 'video')
    const dur = parseFloat(info?.format?.duration || videoStream?.duration || '0')
    const isStatic = !(dur > 0.05)

    // أبعاد زوجية إلزامية لـ yuv420p
    const scale = 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
    const args = ['-y']
    if (isStatic) args.push('-loop', '1', '-t', '2')
    args.push('-i', inPath)
    if (hasAudio) args.push('-c:a', 'aac', '-b:a', '128k')
    else args.push('-an')
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-vf', scale, '-movflags', '+faststart', outPath)

    await run('ffmpeg', args, 90000)

    const mp4 = await readFile(outPath)
    if (!mp4.length) throw new Error('الملف الناتج فاضي')

    await conn.sendMessage(m.chat, {
      video: mp4,
      mimetype: 'video/mp4',
      caption: wrap(`*⌗╏ 🪽 تـم تـحـويـل الـمـلـصـق إلـى فـيـديـو*
*⌗╏ ${hasAudio ? '🪽 بـالصـوت' : '🪽 بـدون صـوت'}${isStatic ? ' • صورة ثابتة (ثانيتين)' : ''}*`)
    }, { quoted: m })

    await m.react('🪽').catch(() => { })
  } catch (e) {
    console.error(`[plugin:فيديو] ${e?.stack || e?.message || e}`)
    await m.reply(wrap(`*⌗╏ 🪽 فـشـل الـتـحـويـل: ${String(e?.message || e).slice(0, 120)}`)).catch(() => { })
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => { })
  }
}

handler.help = ['فيديو (بالرد على ملصق)']
handler.tags = ['tools']
handler.command = ['فيديو', 'ملصق-فيديو', 'ملصق_فيديو', 'tovideo']
export default safe('فيديو', handler)
