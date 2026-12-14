// plugins/اعضاء-ايدي-جروب.js — القسم 4: الأعضاء (ايدي الجروب)
import { frame, line, title } from './_eren.js'

let handler = async (m, { groupMetadata }) => {
  if (!m.isGroup) return m.reply(frame([title('ايدي الجروب'), line('الأمر ده في الجروبات بس')]))
  return m.reply(frame([title('ايدي الجروب'), line(String(groupMetadata?.id || m.chat))]))
}
handler.command = /^(ايدي-جروب|idgroup)$/i
handler.tags = ['section4']
handler.group = true
handler.help = ['ايدي-جروب']
handler.desc = 'ايدي الجروب'
export default handler
