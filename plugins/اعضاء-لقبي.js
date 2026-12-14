// plugins/اعضاء-لقبي.js — القسم 4: الأعضاء (لقب العضو)
import { frame, line, quote, title } from './_eren.js'

const userOf = (id) => {
  if (!global.db) global.db = { data: {} }
  if (!global.db.data) global.db.data = {}
  if (!global.db.data.users) global.db.data.users = {}
  const users = global.db.data.users
  return users[id] || (users[id] = { exp: 0, limit: 0, level: 0, groups: {} })
}

let handler = async (m) => {
  const u = userOf(m.sender)
  const nick = u?.groups?.[m.chat]?.name
  if (!nick) return m.reply(frame([title('لقبي'), line('انت مش مسجل في الجروب ده'), quote('اطلب من الأدمن يسجلك')]))
  return m.reply(frame([title('لقبي'), line(`لقبك: ${nick}`)]))
}
handler.command = /^(لقبي|mynickname)$/i
handler.tags = ['section4']
handler.help = ['لقبي']
handler.desc = 'عرض لقبك في الجروب'
export default handler
