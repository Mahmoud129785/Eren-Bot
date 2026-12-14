// plugins/اعضاء-عملاتي.js — القسم 4: الأعضاء (العملات)
import { frame, line, quote, title } from './_eren.js'

const userOf = (id) => {
  if (!global.db) global.db = { data: {} }
  if (!global.db.data) global.db.data = {}
  if (!global.db.data.users) global.db.data.users = {}
  const users = global.db.data.users
  return users[id] || (users[id] = { exp: 0, limit: 0, level: 0, groups: {} })
}

let handler = async (m, { conn, usedPrefix }) => {
  const who = m.isGroup ? (m.mentionedJid?.[0] || m.sender) : m.sender
  const u = userOf(who)
  const name = await conn.getName(who).catch(() => String(who).split('@')[0])
  return m.reply(frame([title('عملاتك'), line(`الاسم: ${name}`), line(`عملاتك: ${u.limit || 0}`), quote(`${usedPrefix}محفظة`)]))
}
handler.command = /^(عملاتي|ami)$/i
handler.tags = ['section4']
handler.help = ['عملاتي']
handler.desc = 'عرض عملاتك'
export default handler
