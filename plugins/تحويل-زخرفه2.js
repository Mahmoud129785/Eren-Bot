// plugins/تحويل-زخرفه2.js — القسم 5: التحويل (خط ايرين المزخرف)
import { frame, line, quote, title } from './_eren.js'

const F = { a: 'ᥲ', b: 'ᑲ', c: 'ᥴ', d: 'ժ', e: 'ᥱ', f: '𝖿', g: '𝗀', h: 'һ', i: '𝗂', j: 'ȷ', k: 'ƙ', l: 'ᥣ', m: 'm', n: 'ᥒ', o: '᥆', p: 'ρ', q: '𝗊', r: 'ꭇ', s: '᥉', t: '𝗍', u: 'ᥙ', v: '᥎', w: 'ᥕ', x: 'x', y: 'ᥡ', z: 'z' }

let handler = async (m, { text, usedPrefix }) => {
  const src = text || m.quoted?.text || ''
  if (!src) return m.reply(frame([title('زخرفة 2'), line('اكتب النص بعد الأمر'), quote(`${usedPrefix}زخرفه2 eren`)]))
  const out = src.replace(/[a-z]/gi, (c) => F[c.toLowerCase()] || c)
  return m.reply(frame([title('زخرفة 2'), line(out)]))
}
handler.command = /^(زخرفه2|زخرفة2)$/i
handler.tags = ['section2']
handler.help = ['زخرفه2 <نص>']
handler.desc = 'تحويل النص لخط ايرين المزخرف'
export default handler
