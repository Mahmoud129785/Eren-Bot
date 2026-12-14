// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import axios from "axios"
import cheerio from '../core/cheerio.js';import FormData from "form-data"

let handler = async (m, { conn, command }) => {
  if (!m.quoted) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 رد عـلـى مـلـصـق لـتـحـويـلـه إلـى فـيـديـو*
*⌗╏ ✦ مـثـال: .لـفـيـديـو*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }
  
  let mime = m.quoted.mimetype || ""
  if (!/webp/.test(mime)) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 يـجـب أن تـرد عـلـى مـلـصـق بـصـيـغـة webp*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }

  await conn.sendMessage(m.chat, { react: { text: '🪽', key: m.key } })

  try {
    let buffer = await m.quoted.download()

    // رفع إلى ImgBB بدون API Key (باستخدام المسح)
    let form = new FormData()
    form.append('source', buffer, { filename: `sticker-${Date.now()}.webp` })
    form.append('type', 'file')
    form.append('action', 'upload')

    let uploadConfig = {
      method: 'POST',
      url: 'https://imgbb.com/json',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://imgbb.com/',
        'Origin': 'https://imgbb.com',
        ...form.getHeaders()
      },
      data: form
    }

    const uploadRes = await axios.request(uploadConfig)
    const fileUrl = uploadRes.data?.image?.url
    
    if (!fileUrl) throw new Error("فشل رفع الصورة إلى ImgBB!")

    async function webpToMp4(url) {
      const res1 = await axios.get(`https://ezgif.com/webp-to-mp4?url=${encodeURIComponent(url)}`)
      const $ = cheerio.load(res1.data)
      const file = $('input[name="file"]').attr('value')
      if (!file) throw new Error("🪽 فشل في استلام الملف!")

      const form2 = new URLSearchParams({ file, convert: 'Convert WebP to MP4!' })
      const res2 = await axios.post(`https://ezgif.com/webp-to-mp4/${file}`, form2)
      const $2 = cheerio.load(res2.data)
      const link = $2('div#output > p.outfile > video > source').attr('src')
      if (!link) throw new Error("🪽 لم يتم إيجاد رابط الفيديو الناتج!")

      return `https:${link}`
    }

    const mp4Url = await webpToMp4(fileUrl)

    await conn.sendMessage(m.chat, {
      video: { url: mp4Url },
      caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 تـم تـحـويـل الـمـلـصـق إلـى فـيـديـو*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`
    }, { quoted: m })
    
    await m.react('🪽')

  } catch (err) {
    console.error(err)
    m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 فـشـل الـتـحـويـل: ${err.message}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }
}

handler.command = ["لفيديو", "لفيدو"]
export default safe('لفيديو', handler)