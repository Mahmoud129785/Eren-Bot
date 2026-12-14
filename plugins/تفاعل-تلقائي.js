import { deco } from '../core/deco.js'
import { isOn, setOn, subscribe } from '../core/autoreact.js'

let handler = async (m, { conn, args }) => {
  const a = (args[0] || '').trim()
  if (['تفعيل', 'on', 'تشغيل'].includes(a)) {
    setOn(true)
    void Promise.allSettled([global.conn || conn, ...(global.conns || [])].filter(Boolean).map(subscribe))
    return conn.reply(m.chat, deco('تم تفعيل التفاعل التلقائي\nأي منشور جديد في قناة البوت البوت الرئيسي وكل البوتات المنصبة يتفاعلون معه تلقائيا\nللإيقاف: .تفاعل-تلقائي تعطيل'), m)
  }
  if (['تعطيل', 'ايقاف', 'off', 'إيقاف'].includes(a)) {
    setOn(false)
    return conn.reply(m.chat, deco('تم تعطيل التفاعل التلقائي'), m)
  }
  const n = (global.conns || []).filter((c) => c?.user).length + (global.conn?.user ? 1 : 0)
  return conn.reply(m.chat, deco(`حالة التفاعل التلقائي: ${isOn() ? 'مفعل' : 'معطل'}\nعدد البوتات المتصلة: ${n}\nللتفعيل: .تفاعل-تلقائي تفعيل\nللتعطيل: .تفاعل-تلقائي تعطيل`), m)
}
handler.command = /^(تفاعل-تلقائي|تفاعل)$/i
handler.help = ['تفاعل-تلقائي']
handler.tags = ['owner']
handler.rowner = true
export default handler
