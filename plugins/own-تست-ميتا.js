import { MetaRich, sendMeta } from '../core/meta.js'

// تجربة سريعة لرسالة ميتا واحدة (جدول) — باقي الأنواع في أوامر ميتا-* داخل ميتا-قائمة
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t, e = '🪽') => `\u200f*⌗╏${t}*`
const Q = t => `> *⌗╏${t}*`

let handler = async (m, { conn }) => {
  const rich = new MetaRich().markdown('اختبــار رســالة ميتــا').table([
    ['الميزة', 'الحالة'], ['الاتصال', 'يعمل 🪽'], ['الجدول', 'يعمل 🪽'],
  ])
  const fallback = [SEP, L('اختبــار رســالة ميتــا'), Q('مش مدعــوم في الإصــدار ده، وده النــص البديــل'), SEP].join('\n')
  return sendMeta(conn, m.chat, rich, { quoted: m, fallback })
}

handler.help = ['تست-ميتا']
handler.tags = ['owner','section10']
handler.command = /^(تست-ميتا|تست_ميتا|metatest)$/i
handler.rowner = true

export default handler
