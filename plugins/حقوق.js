// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import { addExif } from '../core/sticker.js'
import { CHANNEL_LINK } from '../core/channel.js'

let handler = async (m, { conn, text }) => {
  if (!m.quoted) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 ردد عـلـى الـمـلـصـق الـلـي عـايـز تـضـيـف حـقـوقـه*
*⌗╏ ✦ مـثـال: .حـقـوق ᥱꭇᥱᥒ | ᥱꭇᥱᥒ*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }
  
  let stiker = false
  try {
    let [packname, ...author] = text.split('|')
    author = (author || []).join('|')
    let mime = m.quoted.mimetype || ''
    
    if (!/webp/.test(mime)) {
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 رد عـلـى مـلـصـق بـصـيـغـة webp*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }
    
    let img = await m.quoted.download()
    if (!img) {
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 فـشـل تـحـمـيـل الـمـلـصـق*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }
    
    stiker = await addExif(img, packname || 'ᥱꭇᥱᥒ', author || 'MADE BY Johan')
    
  } catch (e) {
    console.error(e)
    if (Buffer.isBuffer(e)) stiker = e
  } finally {
    if (stiker) {
      await conn.sendMessage(m.chat, { 
        sticker: stiker, 
        mimetype: 'image/webp', 
        contextInfo: {
          externalAdReply: {
            title: "𝑱𝑶𝑯𝑨𝑵",
            body: "ᥱꭇᥱᥒ",
            thumbnailUrl: "",
            mediaUrl: CHANNEL_LINK,
            mediaType: 2,
          }
        }
      }, { quoted: m })
      await m.react('🪽')
    } else {
      m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 حـدث خـطـأ، تـأكـد أنـك ردـيـت عـلـى مـلـصـق*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }
  }
}

handler.command = ['حقوق']
export default safe('حقوق', handler)