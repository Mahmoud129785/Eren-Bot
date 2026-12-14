// plugins/اعضاء-منشن.js — القسم 4: الأعضاء (منشن الجروب)
import { frame, line, quote, title } from './_eren.js'

let handler = async (m, { conn, text, participants, groupMetadata, isAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply(frame([title('منشن'), line('الأمر ده في الجروبات بس')]))
  if (!(isAdmin || isOwner)) return m.reply(frame([title('منشن'), line('محتاج تكون أدمن')]))
  const list = participants || []
  const head = frame([title('منشن الجروب'), line(`الجروب: ${groupMetadata?.subject || ''}`), text ? line(`الرسالة: ${text}`) : '', quote(`الأعضاء: ${list.length}`)])
  const mentions = list.map((p) => p.id)
  const body = `${head}\n${list.map((p) => line(`@${String(p.id).split('@')[0]}`)).join('\n')}`
  return conn.sendMessage(m.chat, { text: body, mentions }, { quoted: m })
}
handler.command = /^(منشن|منشن-الكل|todos)$/i
handler.tags = ['section4']
handler.admin = true
handler.group = true
handler.help = ['منشن <رسالة>']
handler.desc = 'منشن كل أعضاء الجروب'
export default handler
