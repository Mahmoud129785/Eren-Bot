// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import fs from 'fs'
import path from 'path'
import axios from 'axios'
import FormData from 'form-data'
import { fileTypeFromBuffer } from 'file-type'

const handler = async (m, { conn, command }) => {
  const q = m.quoted || m
  const mime = (q.msg || q).mimetype || q.mediaType || ''
  
  if (!mime) {
    return conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 أرسـل الـوسـائـط مـع الأمـر أو رد عـلـى وسـائـط*
*⌗╏ ✦ مـثـال: .لـرابـط*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`,
    }, { quoted: m })
  }

  const media = await q.download()
  const os = await import('os')
  const tempDir = os.tmpdir()

  const ext = mime.split('/')[1] || 'dat'
  const fileName = `media_${Date.now()}.${ext}`
  const filePath = path.join(tempDir, fileName)
  fs.writeFileSync(filePath, media)

  const buffer = fs.readFileSync(filePath)

  await conn.sendMessage(m.chat, {
    react: { text: '🪽', key: m.key }
  })

  const uploadToSupa = async (buffer) => {
    try {
      const form = new FormData()
      form.append('file', buffer, 'upload.jpg')
      // الرافع ده ميت (DNS مش بيتحل) — اتشال من غير ما نضيف API جديد
      return null
    } catch (err) {
      console.error('خطأ Supa:', err?.response?.data || err.message)
      return null
    }
  }

  const uploadToTmpFiles = async (filePath) => {
    try {
      const buf = fs.readFileSync(filePath)
      const { ext, mime } = await fileTypeFromBuffer(buf)
      const form = new FormData()
      form.append('file', buf, {
        filename: `${Date.now()}.${ext}`,
        contentType: mime
      })
      const res = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
        headers: form.getHeaders()
      })
      return res.data.data.url.replace('s.org/', 's.org/dl/')
    } catch (err) {
      console.error('خطأ TmpFiles:', err)
      return null
    }
  }

  const uploadToUguu = async (filePath) => {
    try {
      const form = new FormData()
      form.append('files[]', fs.createReadStream(filePath))
      // الرافع ده ميت (DNS مش بيتحل) — اتشال من غير ما نضيف API جديد
      return null
    } catch (err) {
      console.error('خطأ Uguu:', err)
      return null
    }
  }

  const uploadToFreeImageHost = async (buffer) => {
    try {
      const form = new FormData()
      form.append('source', buffer, 'file')
      const res = await axios.post('https://freeimage.host/api/1/upload', form, {
        params: {
          key: '6d207e02198a847aa98d0a2a901485a5'
        },
        headers: form.getHeaders()
      })
      return res.data.image?.url || null
    } catch (err) {
      console.error('خطأ FreeImageHost:', err?.response?.data || err.message)
      return null
    }
  }

  const [supa, tmp, uguu, freehost] = await Promise.all([
    Promise.resolve(null),
    uploadToTmpFiles(filePath),
    Promise.resolve(null),
    uploadToFreeImageHost(buffer),
  ])

  let message = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 تـم الـرفـع بـنـجـاح*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

  if (supa) message += `\n*⌗╏ 🪽 الـرابـط الأول:* ${supa}`
  if (tmp) message += `\n*⌗╏ 🪽 الـرابـط الـثـانـي:* ${tmp}`
  if (uguu) message += `\n*⌗╏ 🪽 الـرابـط الـثـالـث:* ${uguu}`
  if (freehost) message += `\n*⌗╏ 🪽 الـرابـط الـرابـع:* ${freehost}`

  message += `\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`

  await conn.sendMessage(m.chat, { text: message }, { quoted: m })
  await conn.sendMessage(m.chat, { react: { text: '🪽', key: m.key } })

  fs.unlinkSync(filePath)
}

handler.command = ['لرابط']
export default safe('لرابط', handler)