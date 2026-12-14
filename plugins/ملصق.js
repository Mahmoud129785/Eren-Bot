// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import { sticker } from '../core/sticker.js'
import '../core/uploadFile.js';
import '../core/uploadImage.js';
import '../core/webp2mp4.js';

let handler = async (m, { conn, args }) => {
  let stiker = false
  let userId = m.sender

  let packstickers = (global.db && global.db.data && global.db.data.users && global.db.data.users[userId]) || {}
  let texto1 = packstickers.text1 || 'ᥱꭇᥱᥒ'
  let texto2 = packstickers.text2 || 'MADE BY Johan'

  try {
    let q = m.quoted ? m.quoted : m
    let mime = (q.msg || q).mimetype || q.mediaType || ''
    let txt = args.join(' ')

    if (!mime && !args[0]) {
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 أرسـل صـورة أو فـيـديـو لـتـحـويـلـه إلـى مـلـصـق*
*⌗╏ ✦ مـثـال: .مـلـصـق*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }

    if (/webp|image|video/g.test(mime) && q.download) {
      if (/video/.test(mime) && (q.msg || q).seconds > 15) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 لا يـمـكـن أن يـزيـد الـفـيـديـو عـن 15 ثـانـيـة*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
      }

      let buffer = await q.download()
      await m.react('🪽')

      let marca = txt ? txt.split(/[\u2022|]/).map(part => part.trim()) : [texto1, texto2]

      stiker = await sticker(buffer, false, marca[0], marca[1])

    } else if (args[0] && isUrl(args[0])) {
      let buffer = await sticker(false, args[0], texto1, texto2)
      stiker = buffer

    } else {
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 أرسـل صـورة أو فـيـديـو لـتـحـويـلـه*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }

  } catch (e) {
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 حـدث خـطـأ: ${e.message}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    await m.react('🪽')

  } finally {
    if (stiker) {
      await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
      await m.react('🪽')
    }
  }
}

handler.command = ['ملصق', 'لملصق']
export default safe('ملصق', handler)

const isUrl = (text) => {
  return text.match(new RegExp(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)(jpe?g|gif|png)/, 'gi'))
}