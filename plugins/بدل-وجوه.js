import { decoLine } from '../core/deco.js'
/**
 * Api By Johan Dev
 * Code By Johan Dev
 * قناة المطور: https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C
 * AI Face Swap — تبديل الوجوه 
 */

import crypto from 'crypto'
import path from 'path'
import { generateWAMessageFromContent, prepareWAMessageMedia, downloadContentFromMessage } from '@whiskeysockets/baileys'
const H = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*أهلـــاً بــك فــي قســم تبديـــل الوجـــوه*

⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

const F = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

/* ═══════════════════════════════════════════════════
    الإعدادات
   ═══════════════════════════════════════════════════ */

const BASE = 'https://aifaceswap.io'
const CDN_PREFIX = 'https://art-global.ezmaker.ai/'
const OSS_PREFIX = 'https://yimeta-ai-face-swap.oss-us-west-1.aliyuncs.com/'
const RSA_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCwlO+boC6cwRo3UfXVBadaYwcX
0zKS2fuVNY2qZ0dgwb1NJ+/Q9FeAosL4ONiosD71on3PVYqRUlL5045mvH2K9i8b
AFVMEip7E6RMK6tKAAif7xzZrXnP1GZ5Rijtqdgwh+YmzTo39cuBCsZqK9oEoeQ3
r/myG9S+9cR5huTuFQIDAQAB
-----END PUBLIC KEY-----`
const SECRET = '1H5tRtzsBkqXcaJ'
const APP_ID_V1 = 'aifaceswap_v1'
const FALLBACK_FP = crypto.randomUUID()
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'

const sessions = new Map()

let themeVersion = ''
let currentCookies = ''

function wrap(text) {
  return `${H}\n\n${String(text).split('\n').map(decoLine).join('\n')}\n\n${F}`
}

/* ═══════════════════════════════════════════════════
    Helpers
   ═══════════════════════════════════════════════════ */

function updateCookies(res) {
  const setCookieHeader = res.headers.get('set-cookie')
  if (!setCookieHeader) return
  const cookies = setCookieHeader.split(/,(?=\s*[a-zA-Z0-9_-]+\s*=)/).map((c) => c.split(';')[0])
  if (currentCookies) {
    const currentObj = currentCookies.split('; ').reduce((acc, c) => {
      const [k, v] = c.split('=')
      acc[k] = v
      return acc
    }, {})
    cookies.forEach((c) => {
      const [k, v] = c.split('=')
      currentObj[k] = v
    })
    currentCookies = Object.entries(currentObj).map(([k, v]) => `${k}=${v}`).join('; ')
  } else {
    currentCookies = cookies.join('; ')
  }
}

function makeid(len) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < len; i++) s += chars.charAt(Math.floor(Math.random() * chars.length))
  return s
}

function aesCbcEncrypt(text, keyIvStr) {
  const key = Buffer.from(keyIvStr, 'utf8')
  const iv = Buffer.from(keyIvStr, 'utf8')
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return encrypted.toString('base64')
}

function rsaEncrypt(text) {
  const buf = Buffer.from(text, 'utf8')
  const encrypted = crypto.publicEncrypt(
    { key: RSA_PUBLIC_KEY, padding: crypto.constants.RSA_PKCS1_PADDING },
    buf
  )
  return encrypted.toString('base64')
}

function signx() {
  const t = Math.floor(Date.now() / 1000)
  const i = crypto.randomUUID()
  const n = makeid(16)
  const o = rsaEncrypt(n)
  const a = aesCbcEncrypt(`${APP_ID_V1}:${SECRET}:${t}:${i}:${o}`, n)
  return { app_id: APP_ID_V1, t, nonce: i, sign: a, secret_key: o, aesSecret: n }
}

function getFPencrypt(fp, aesSecret) {
  return aesCbcEncrypt(`${APP_ID_V1}:${fp}`, aesSecret)
}

async function aesGcmEncrypt(obj) {
  const json = JSON.stringify(obj)
  const key = crypto.createHash('sha256').update(themeVersion).digest()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, encrypted, tag]).toString('base64')
}

function baseHeaders(extra = {}) {
  const h = {
    'User-Agent': USER_AGENT,
    Origin: BASE,
    Referer: `${BASE}/`,
    'theme-version': themeVersion,
    'X-code': String(Date.now()),
    ...extra,
  }
  if (currentCookies) h.Cookie = currentCookies
  return h
}

/* ═══════════════════════════════════════════════════
    API
   ═══════════════════════════════════════════════════ */

async function bootstrap() {
  const res = await fetch(`${BASE}/`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  })
  updateCookies(res)
  const html = await res.text()
  const m = html.match(/data-kt-theme-version="([^"]+)"/)
  if (!m) throw new Error('فشــل جيــب إصــدار الثيــم')
  themeVersion = m[1]
}

async function api(pathUrl, body, extraHeaders = {}) {
  const res = await fetch(`${BASE}${pathUrl}`, {
    method: 'POST',
    headers: baseHeaders({ 'Content-Type': 'application/json', ...extraHeaders }),
    body: JSON.stringify(body),
  })
  updateCookies(res)
  return await res.json()
}

/* ═══════════════════════════════════════════════════
    رفع الصور
   ═══════════════════════════════════════════════════ */

async function uploadImageBuffer(buffer, ext = 'jpg') {
  const md5 = crypto.createHash('md5').update(buffer).digest('hex')
  const filename = `${md5}.${ext}`

  const initRes = await api('/api/upload_file', { file_name: filename, type: 'image' })
  if (initRes.code !== 200) throw new Error(initRes.message || 'فشل init الرفع')

  const presignedUrl = initRes.data.url
  let cdnUrl = null

  try {
    const putRes = await fetch(presignedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': `image/${ext}`,
        'x-oss-storage-class': 'Standard',
      },
      body: buffer,
    })
    if (!putRes.ok) throw new Error('فشل OSS PUT')
    cdnUrl = presignedUrl.split('?')[0].split(OSS_PREFIX)[1]
  } catch (e) {
    const form = new FormData()
    form.append('file', new Blob([buffer], { type: `image/${ext}` }), filename)
    form.append('type', 'image')
    const fbRes = await fetch(`${BASE}/api/upload_oss_file`, {
      method: 'POST',
      headers: baseHeaders(),
      body: form,
    })
    const fbJson = await fbRes.json()
    if (fbJson.code !== 200) throw new Error(fbJson.message || 'فشل الرفع البديل')
    cdnUrl = fbJson.data.url
  }

  return { cdnUrl, extra_data: initRes.data.extra_data || {} }
}

/* ═══════════════════════════════════════════════════
    Face Swap
   ═══════════════════════════════════════════════════ */

async function generateFaceSwap(sourceCdnUrl, faceCdnUrl, sourceExtra, faceExtra) {
  const sign = signx()
  const fp1 = getFPencrypt(FALLBACK_FP, sign.aesSecret)
  const sourceStem = path.basename(sourceCdnUrl).split('.')[0]
  const faceStem = path.basename(faceCdnUrl).split('.')[0]
  const nonce = crypto.createHash('md5').update(`${sourceStem}:${faceStem}`).digest('hex')

  const data = await aesGcmEncrypt({
    source_image: sourceCdnUrl,
    face_image: faceCdnUrl,
    type_1: sourceExtra?.type_1 || 0,
    type_2: faceExtra?.type_2,
  })

  const res = await fetch(`${BASE}/api/generate_face_v1`, {
    method: 'POST',
    headers: baseHeaders({
      fp: FALLBACK_FP,
      fp1,
      'Content-Type': 'application/json',
      'x-guide': sign.secret_key,
      'x-sign': sign.sign,
      nonce,
    }),
    body: JSON.stringify({ request_type: 2, data }),
  })
  updateCookies(res)
  const json = await res.json()
  if (json.code !== 200) throw new Error('فشل التوليد: ' + (json.message || JSON.stringify(json)))
  if (json.data && json.data.need_login) throw new Error('الحد اليــومي خلــص (جــرب IP تانــي')

  return { taskId: json.data.task_id, nonce, immediate: json.data.result_image || null }
}

async function pollStatus(taskId, nonce) {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000))
    const json = await api('/api/check_status', { task_id: taskId, nonce })
    if (json.code !== 200) throw new Error(json.message || 'فشل فحص الحالة')
    if (json.data.status === 2) return json.data.result_image
    if (json.data.status === 3) throw new Error('فشل التبديل على السيرفر')
    if (json.data.status === -1) throw new Error('المهمة غير موجودة')
  }
  throw new Error('وقت الانتظار خلص')
}

/* ═══════════════════════════════════════════════════
    تنزيل الصور من واتساب
   ═══════════════════════════════════════════════════ */

async function downloadImageFromMessage(msg) {
  if (!msg) return null
  let imageMessage = null

  if (msg.imageMessage) imageMessage = msg.imageMessage
  else if (msg.viewOnceMessage?.message?.imageMessage) imageMessage = msg.viewOnceMessage.message.imageMessage
  else if (msg.viewOnceMessageV2?.message?.imageMessage) imageMessage = msg.viewOnceMessageV2.message.imageMessage

  if (!imageMessage) return null

  try {
    let buffer = Buffer.alloc(0)
    const stream = await downloadContentFromMessage(imageMessage, 'image')
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
    return buffer.length ? buffer : null
  } catch {
    return null
  }
}

/* ═══════════════════════════════════════════════════
    إرسال أزرار
   ═══════════════════════════════════════════════════ */

async function sendList(conn, chatId, quoted, title, sections, btnTitle, thumbUrl) {
  try {
    const btn = {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title: btnTitle, sections }),
    }
    let img = null
    if (thumbUrl) {
      try {
        img = await prepareWAMessageMedia({ image: { url: thumbUrl } }, { upload: conn.waUploadToServer })
      } catch {}
    }
    const interactiveMessage = {
      body: { text: wrap(title) },
      footer: { text: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*' },
      nativeFlowMessage: { buttons: [btn] },
    }
    if (img) interactiveMessage.header = { hasMediaAttachment: true, ...img }

    const msg = generateWAMessageFromContent(
      chatId,
      { viewOnceMessage: { message: { interactiveMessage } } },
      { userJid: conn.user.jid, quoted }
    )
    return conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })
  } catch (e) {
    let text = wrap(title) + '\n\n'
    sections.forEach((sec) => sec.rows.forEach((r) => { text += `• ${r.title} → ${r.id}\n` }))
    return conn.sendMessage(chatId, { text }, { quoted })
  }
}

/* ═══════════════════════════════════════════════════
    Handler
   ═══════════════════════════════════════════════════ */

let handler = async function (m, { conn, args, usedPrefix, command, text }) {

  /* ═══ زر: تبديل ═══ */
  if (command === 'fs_swap') {
    const sess = sessions.get(m.sender)
    if (!sess?.source || !sess?.face) {
      await m.react('')
      return m.reply(wrap('الجلســة انتهــت — ابعــت الصــورتين الأول'))
    }

    await m.react('')
    const statusMsg = await conn.sendMessage(m.chat, {
      text: wrap('ببــدّل الوجــوه...\n\n*⌗╏اســتنى شويــة (20-60 ثانيــة)*'),
    }, { quoted: m })

    let lastEdit = 0
    const edit = async (t) => {
      const now = Date.now()
      if (now - lastEdit < 2500) return
      lastEdit = now
      try {
        await conn.sendMessage(m.chat, { text: wrap(t), edit: statusMsg.key })
      } catch {}
    }

    try {
      await edit('بتوصّــل بالسيرفــر...')
      await bootstrap()

      await edit('برفــع أول صــورة...')
      const srcUp = await uploadImageBuffer(sess.source, 'jpg')

      await edit('برفــع صــورة الوجــه...')
      const faceUp = await uploadImageBuffer(sess.face, 'jpg')

      await edit('᥉ᥕᥲρρ𝗂ᥒ𝗀...')
      const gen = await generateFaceSwap(srcUp.cdnUrl, faceUp.cdnUrl, srcUp.extra_data, faceUp.extra_data)
      const resultImage = gen.immediate || (await pollStatus(gen.taskId, gen.nonce))

      const resultUrl = CDN_PREFIX + resultImage

      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}

      await conn.sendMessage(m.chat, {
        image: { url: resultUrl },
        caption: wrap('الوجــوه اتبدّلــت بنجــاح'),
      }, { quoted: m })

      await m.react('')

      return sendList(conn, m.chat, m,
        'نجــي لإيــه؟',
        [{
          title: '️ الإجراءات',
          rows: [
            { header: '', title: 'بــدّل تانــي', description: 'نفس الصــور', id: '.fs_swap' },
            { header: '', title: 'صــور جديــدة', description: 'ارفــع صــورتين جداد', id: '.fs_clear' },
            { header: '️', title: '️ مسح', description: 'امســح الجلســة', id: '.fs_clear' },
          ],
        }],
        'اختار عملية',
        resultUrl
      )
    } catch (err) {
      console.error('[FaceSwap]', err)
      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
      await m.react('')
      await m.reply(wrap(`التبديـــل فشــل\n*⌗╏${err.message}*`))
    }
    return
  }

  /* ═══ زر: مسح ═══ */
  if (command === 'fs_clear') {
    sessions.delete(m.sender)
    await m.react('')
    return m.reply(wrap('الجلســة اتمسحــت — ابعــت صــور جديــدة'))
  }

  /* ═══ الأمر الرئيسي: استقبال الصور ═══ */
  const currentImg = await downloadImageFromMessage(m.message)
  const quotedImg = m.quoted ? await downloadImageFromMessage(m.quoted.message || m.quoted.fakeObj?.message) : null

  const sess = sessions.get(m.sender) || {}

  if (currentImg && !sess.source) {
    sessions.set(m.sender, { ...sess, source: currentImg, at: Date.now() })
    await m.react('1️⃣')
    return m.reply(wrap(
      `أول صـــورة وصلـــت (المصـــدر\n\nدلوقـــت ابعـــت الصـــورة التانيـــة (الوجـــه\n*⌗╏أو اعمـــل ريبلـــاي علــى صـــورة بـ ${usedPrefix}${command}*`
    ))
  }

  if (currentImg && sess.source && !sess.face) {
    sessions.set(m.sender, { ...sess, face: currentImg, at: Date.now() })
    await m.react('2️⃣')

    return sendList(conn, m.chat, m,
      `2️⃣ تم استلام الصورة الثانية (الوجه)\n\n اختر الإجراء`,
      [{
        title: '️ الإجراءات',
        rows: [
          { header: '', title: 'بدّل الوجوه دلوقت', description: 'ابدأ العملية', id: '.fs_swap' },
          { header: '️', title: '️ مسح', description: 'من الأول', id: '.fs_clear' },
        ],
      }],
      'اختار عملية'
    )
  }

  if (quotedImg && !sess.source) {
    sessions.set(m.sender, { ...sess, source: quotedImg, at: Date.now() })
    await m.react('1️⃣')
    return m.reply(wrap(
      `أول صــورة وصلت (المصــدر\n\nدلوقــت ابعــت الصــورة التانيــة (الوجــه`
    ))
  }

  if (quotedImg && sess.source && !sess.face) {
    sessions.set(m.sender, { ...sess, face: quotedImg, at: Date.now() })
    await m.react('2️⃣')
    return sendList(conn, m.chat, m,
      `2️⃣ تم استلام الصورة الثانية (الوجه)\n\n اختر الإجراء`,
      [{
        title: '️ الإجراءات',
        rows: [
          { header: '', title: 'بدّل الوجوه دلوقت', description: 'ابدأ العملية', id: '.fs_swap' },
          { header: '️', title: '️ مسح', description: 'من الأول', id: '.fs_clear' },
        ],
      }],
      'اختار عملية'
    )
  }

  await m.react('')
  return m.reply(wrap(
    `تبديـــل وجـــوه بالذكـــاء الاصطناعـــي\n\n*⌗╏mᥱ𝗍һ᥆ժ*\nابعـــت أول صـــورة (المصـــدر\nابعـــت الصـــورة التانيـــة (الوجـــه\nاختـــار تبديـــل الوجـــوه\n\n*⌗╏᥆ꭇ*\n*⌗╏اعمـــل ريبلـــاي علــى صـــورة بـ ${usedPrefix}${command}*\nأو ابعـــت صورتيـــن ورا بعــض\n\nأوامـــر إضافيـــة\n*⌗╏${usedPrefix}𝖿𐑈_swap — ابـــدأ التبديـــل*\n*⌗╏${usedPrefix}𝖿𐑈_clear — تمســـح الجلســـة*`
  ))
}

handler.command = ['faceswap', 'fs', 'بدل-وجوه', 'fs_swap', 'fs_clear']
handler.tags = ['ai', 'tools']
handler.help = ['faceswap (ارسل صورتين)']
handler.limit = 5

export default handler