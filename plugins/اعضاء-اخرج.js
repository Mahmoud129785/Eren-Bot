// plugins/اعضاء-اخرج.js — القسم 4: الأعضاء (خروج البوت من الجروب)
import { frame, line, title } from './_eren.js'

let handler = async (m, { conn }) => {
  await conn.reply(m.chat, frame([title('خروج'), line('ماشي بأمر المطور')]), m)
  await conn.groupLeave(m.chat)
}
handler.command = /^(اخرج|اطلع|غادر)$/i
handler.tags = ['section4']
handler.group = true
handler.owner = true
handler.help = ['اخرج']
handler.desc = 'خروج البوت من الجروب'
export default handler
