// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import fetch from 'node-fetch'
import { writeFileSync, unlinkSync, readFileSync, existsSync } from 'fs'
import { execSync } from 'child_process'
import crypto from 'crypto'
import https from 'https'
import 'axios';
import { pinterest } from '../core/pinterest.js'

const H = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 حـزمـة مـلـصـقـات*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

const F = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`

;
;
;

/* اتشال: بقى بيستخدم core/pinterest.js */

async function searchPinterest(query, needed = 100) {
   // المصدر الوحيد لبينتريست: core/pinterest.js
   const r = await pinterest.searchPins(query, { page_size: Math.min(Math.max(needed, 10), 50) })
   const statics = []
   const animated = []
   for (const p of (r.results || [])) {
      if (p.isVideo && p.video && p.video.url) animated.push(p.video.url)
      else if (p.image) statics.push(p.image)
   }
   return { static: [...new Set(statics)].slice(0, needed), animated: [...new Set(animated)].slice(0, needed) }
}

async function getSharp() {
  try {
    const mod = await import('sharp')
    return mod.default
  } catch {
    throw new Error('🪽 مكتبة sharp غير مثبتة\n🪽 npm i sharp')
  }
}

async function makeTrayWebp(buffer) {
  const sharp = await getSharp()
  return sharp(buffer, { animated: false }).resize(252, 252, { fit: 'cover' }).webp().toBuffer()
}

async function makeBlankTrayWebp() {
  const sharp = await getSharp()
  return sharp({ create: { width: 252, height: 252, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).webp().toBuffer()
}

async function makeThumbnailJpeg(buffer) {
  const sharp = await getSharp()
  return sharp(buffer).resize(252, 252, { fit: 'cover' }).jpeg().toBuffer()
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest()
}

function toB64Url(buffer) {
  return Buffer.from(buffer).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function uploadToServer(conn, buffer, { hkdf, mediaPath, mediaKey = crypto.randomBytes(32) }) {
  const expanded = Buffer.from(crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from(hkdf), 112))
  const iv = expanded.subarray(0, 16)
  const cipherKey = expanded.subarray(16, 48)
  const macKey = expanded.subarray(48, 80)
  const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv)
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()])
  const mac = crypto.createHmac('sha256', macKey).update(iv).update(encrypted).digest().subarray(0, 10)
  const encBuffer = Buffer.concat([encrypted, mac])
  const fileSha256 = sha256(buffer)
  const fileEncSha256 = sha256(encBuffer)

  let auth = null
  let hosts = []
  if (typeof conn.refreshMediaConn === 'function') {
    const mc = await conn.refreshMediaConn(true)
    auth = mc && mc.auth
    hosts = ((mc && mc.hosts) || []).map(h => h.hostname || h.host).filter(Boolean)
  }
  if (!auth || !hosts.length) throw new Error('رفع الوسائط مش متاح في النسخة دي')

  const token = encodeURIComponent(fileEncSha256.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''))

  let lastError = null

  for (const host of hosts) {
    try {
      const json = await new Promise((resolve, reject) => {
        const url = new URL(`https://${host}${mediaPath}/${token}?auth=${encodeURIComponent(auth)}&token=${token}`)
        const req = https.request({
          hostname: url.hostname, port: 443, path: url.pathname + url.search, method: 'POST',
          headers: { Origin: 'https://web.whatsapp.com', Referer: 'https://web.whatsapp.com/', 'Content-Type': 'application/octet-stream', 'Content-Length': encBuffer.length }
        }, (res) => {
          let body = ''
          res.on('data', c => body += c)
          res.on('end', () => {
            if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`فشل الرفع ${res.statusCode}`))
            try { resolve(JSON.parse(body)) } catch { reject(new Error('رد غير JSON')) }
          })
        })
        req.on('error', reject)
        req.write(encBuffer)
        req.end()
      })
      const directPath = json.direct_path ?? json.directPath ?? json.url ?? json.path
      if (!directPath) throw new Error('directPath غير موجود')
      return { mediaKey, fileLength: buffer.length, fileSha256, fileEncSha256, directPath, ...json }
    } catch (e) { lastError = e }
  }
  throw lastError ?? new Error('جميع محاولات الرفع فشلت')
}

async function sendStickerPack(conn, m, pack, query) {
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  const stickersMetadata = []

  for (const item of pack) {
    const fileName = `${toB64Url(sha256(item.buffer))}.webp`
    zip.file(fileName, item.buffer)
    stickersMetadata.push({
      fileName,
      isAnimated: item.isAnimated,
      emojis: [''],
      accessibilityLabel: '',
      isLottie: false,
      mimetype: 'image/webp'
    })
  }

  const trayIconFileName = 'tray_icon.webp'
  const traySource = pack.find(v => !v.isAnimated)?.buffer || pack[0]?.buffer
  const trayBuffer = traySource ? await makeTrayWebp(traySource) : await makeBlankTrayWebp()
  zip.file(trayIconFileName, trayBuffer)

  const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })

  const packUpload = await uploadToServer(conn, archive, { hkdf: 'WhatsApp Sticker Pack Keys', mediaPath: '/mms/sticker-pack' })
  const thumbnailBuffer = await makeThumbnailJpeg(trayBuffer)
  const thumbUpload = await uploadToServer(conn, thumbnailBuffer, { hkdf: 'WhatsApp Sticker Pack Thumbnail Keys', mediaPath: '/mms/thumbnail-sticker-pack', mediaKey: packUpload.mediaKey })

  const contextInfo = {
    isForwarded: true,
    forwardingScore: 999,
    }

  await conn.relayMessage(m.chat, {
    messageContextInfo: { messageSecret: crypto.randomBytes(32) },
    stickerPackMessage: {
      stickerPackId: 'Pack_' + crypto.randomBytes(8).toString('hex'),
      name: 'ᥱꭇᥱᥒ',
      publisher: 'MADE BY Johan',
      packDescription: `${query}`,
      stickers: stickersMetadata,
      fileLength: packUpload.fileLength,
      fileSha256: packUpload.fileSha256,
      fileEncSha256: packUpload.fileEncSha256,
      mediaKey: packUpload.mediaKey,
      directPath: packUpload.directPath,
      mediaKeyTimestamp: Math.floor(Date.now() / 1000),
      stickerPackSize: packUpload.fileLength,
      stickerPackOrigin: 2,
      trayIconFileName,
      thumbnailDirectPath: thumbUpload.directPath,
      thumbnailSha256: thumbUpload.fileSha256,
      thumbnailEncSha256: thumbUpload.fileEncSha256,
      thumbnailHeight: 252,
      thumbnailWidth: 252,
      imageDataHash: thumbUpload.fileSha256.toString('base64'),
      contextInfo: contextInfo
    }
  }, { quoted: m })
}

async function makeWebp(buffer, index) {
  const ts = Date.now()
  const inputPath = `./tmp_pk_${ts}_${index}.jpg`
  const outputPath = `./tmp_pk_${ts}_${index}.webp`
  try {
    writeFileSync(inputPath, buffer)
    execSync(`ffmpeg -y -i "${inputPath}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -q:v 80 "${outputPath}"`, { stdio: 'pipe' })
    let result = readFileSync(outputPath)
    return { buffer: result, isAnimated: false }
  } finally {
    try { if (existsSync(inputPath)) unlinkSync(inputPath) } catch {}
    try { if (existsSync(outputPath)) unlinkSync(outputPath) } catch {}
  }
}

async function makeAnimatedWebp(buffer, index) {
  const ts = Date.now()
  const inputPath = `./tmp_pk_a_${ts}_${index}.gif`
  const outputPath = `./tmp_pk_a_${ts}_${index}.webp`
  try {
    writeFileSync(inputPath, buffer)
    execSync(`ffmpeg -y -i "${inputPath}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -q:v 80 -preset default -an "${outputPath}"`, { stdio: 'pipe' })
    let result = readFileSync(outputPath)
    return { buffer: result, isAnimated: true }
  } finally {
    try { if (existsSync(inputPath)) unlinkSync(inputPath) } catch {}
    try { if (existsSync(outputPath)) unlinkSync(outputPath) } catch {}
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {

  if (!text) {
    await m.react('🪽')
    return conn.reply(m.chat, `${H}
*⧉┆↜ الاستخدام:*
*⧉┆↜ ${usedPrefix + command} <بحث> <عدد>*

*⧉┆↜ أمثلة:*
*⧉┆↜ ${usedPrefix + command} anime 10*
*⧉┆↜ ${usedPrefix + command} naruto 30*
*⧉┆↜ ${usedPrefix + command} cat*

*⧉┆↜ ملاحظة:*
*⧉┆↜ العدد الأقصى 100 ملصق*

${F}`, m)
  }

  let query = text
  let count = 10
  const parts = text.split(' ')
  const lastPart = parts[parts.length - 1]
  if (!isNaN(lastPart) && parts.length > 1) {
    count = Math.min(100, Math.max(1, parseInt(lastPart)))
    query = parts.slice(0, -1).join(' ')
  }

  await m.react('🪽')

  let statusMsg = await conn.reply(m.chat, `${H}
*⧉┆↜ جـاري البحث عن:* ${query}
*⧉┆↜ الـعـدد المطلوب:* ${count}
*⧉┆↜ 🪽 يرجى الانتظار...*

${F}`, m)

  try {
    const images = await searchPinterest(query, count)
    const allStatic = images.static
    const allAnimated = images.animated

    if (allStatic.length === 0 && allAnimated.length === 0) {
      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
      await m.react('🪽')
      return conn.reply(m.chat, `${H}
*⧉┆↜ 🪽 لا توجد نتائج لـ:* ${query}

${F}`, m)
    }

    const pack = []
    const UA = 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36'

    for (let i = 0; i < allStatic.length && pack.length < count; i++) {
      try {
        const res = await fetch(allStatic[i], { headers: { 'User-Agent': UA }, timeout: 10000 })
        if (!res.ok) continue
        const buffer = Buffer.from(await res.arrayBuffer())
        const webp = await makeWebp(buffer, i)
        pack.push(webp)
      } catch {}
    }

    for (let i = 0; i < allAnimated.length && pack.length < count; i++) {
      try {
        const res = await fetch(allAnimated[i], { headers: { 'User-Agent': UA }, timeout: 15000 })
        if (!res.ok) continue
        const buffer = Buffer.from(await res.arrayBuffer())
        const webp = await makeAnimatedWebp(buffer, i)
        pack.push(webp)
      } catch {}
    }

    if (pack.length === 0) {
      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
      await m.react('🪽')
      return conn.reply(m.chat, `${H}
*⧉┆↜ 🪽 تعذر معالجة اي ملصق*

${F}`, m)
    }

    try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}

    await sendStickerPack(conn, m, pack, query)

    await m.react('🪽')
    await conn.reply(m.chat, `${H}
*⧉┆↜ 🪽 تـم إنـشـاء حـزمـة الملصقات*
*⧉┆↜ الـبـحـث:* ${query}
*⧉┆↜ عـدد الملصقات:* ${pack.length}

${F}`, m)

  } catch (e) {
    console.error(e)
    try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
    await m.react('🪽')
    conn.reply(m.chat, `${H}
*⧉┆↜ 🪽 حـدث خـطأ:*
*⧉┆↜ ${e.message}*

${F}`, m)
  }
}

handler.help = ['ملصقات <بحث> <عدد>']
handler.command = ['حزمة', 'باكج', 'stickerpack', 'pack']
handler.tags = ['sticker', 'tools']
handler.limit = 3

export default safe('حزمة', handler)
