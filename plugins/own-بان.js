import { deco, decoLine, styled, tatweel } from '../core/deco.js'

const DIV = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'
// .بان       : the bot goes silent in this group for everyone except its installer (the bot's own account) and the developer
// .الغاء_بان : turns the bot back on in this group
let handler = async (m, { conn, command, isOwner }) => {
  if (!isOwner) return
  const R = (t) => conn.reply(m.chat, deco(t), m)
  if (!m.isGroup) return R(`${tatweel('هذا')} ${tatweel('الامر')} ${tatweel('للجروبات')} ${tatweel('فقط')}`)
  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {})
  const unban = /^(الغاء_بان|فك_بان|فك-بان)$/i.test(command)
  if (unban) {
    if (!chat.isBanned) return R(`${tatweel('البوت')} ${tatweel('شغال')} ${tatweel('بالفعل')} ${tatweel('في')} ${tatweel('الجروب')}`)
    chat.isBanned = false
    return conn.sendMessage(m.chat, { text: [DIV, decoLine(styled('Bot unbanned')), decoLine(`${tatweel('رجع')} ${tatweel('البوت')} ${tatweel('يرد')} ${tatweel('على')} ${tatweel('الجميع')}`), DIV, FOOT].join('\n') }, { quoted: m })
  }
  if (chat.isBanned) return R(`${tatweel('البوت')} ${tatweel('محظور')} ${tatweel('بالفعل')} ${tatweel('في')} ${tatweel('الجروب')}`)
  chat.isBanned = true
  return conn.sendMessage(m.chat, { text: [DIV, decoLine(styled('Bot banned')), decoLine(`${tatweel('البوت')} ${tatweel('ما')} ${tatweel('يرد')} ${tatweel('على')} ${tatweel('احد')} ${tatweel('في')} ${tatweel('الجروب')}`), decoLine(`${tatweel('للتشغيل')} : .الغاء_بان`), DIV, FOOT].join('\n') }, { quoted: m })
}
handler.help = ['بان', 'الغاء_بان']
handler.tags = ['owner','section10']
handler.command = /^(بان|حظر|الغاء_بان|فك_بان|فك-بان)$/i
handler.owner = true
export default handler
