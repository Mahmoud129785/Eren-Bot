// plugins/ترفيه-النرد.js — القسم 3: الترفيه (نرد)
import { frame, line, quote, title } from './_eren.js'

let handler = async (m, { usedPrefix }) => {
  const n = Math.floor(Math.random() * 6) + 1
  const faces = ['١', '٢', '٣', '٤', '٥', '٦']
  return m.reply(frame([title('النرد'), line(`النتيجة: ${faces[n - 1]}`), quote(`جرّب تاني: ${usedPrefix}نرد`)]))
}
handler.command = /^(نرد|dice|dado)$/i
handler.tags = ['section3', 'fun']
handler.help = ['نرد']
handler.desc = 'رمي النرد'
export default handler
