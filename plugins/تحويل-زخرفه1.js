// plugins/تحويل-زخرفه1.js — القسم 5: التحويل (خط عريض)
import { frame, line, quote, title } from './_eren.js'

const MAP = { a: '𝙰', b: '𝙱', c: '𝙲', d: '𝙳', e: '𝙴', f: '𝙵', g: '𝙶', h: '𝙷', i: '𝙸', j: '𝙹', k: '𝙺', l: '𝙻', m: '𝙼', n: '𝙽', o: '𝙾', p: '𝙿', q: '𝚀', r: '𝚁', s: '𝚂', t: '𝚃', u: '𝚄', v: '𝚅', w: '𝚆', x: '𝚇', y: '𝚈', z: '𝚉' }

let handler = async (m, { text, usedPrefix }) => {
  const src = text || m.quoted?.text || ''
  if (!src) return m.reply(frame([title('زخرفة 1'), line('اكتب النص بعد الأمر'), quote(`${usedPrefix}زخرفه1 eren`)]))
  const out = src.replace(/[a-z]/gi, (c) => MAP[c.toLowerCase()] || c)
  return m.reply(frame([title('زخرفة 1'), line(out)]))
}
handler.command = /^(زخرفه1|زخرفة1)$/i
handler.tags = ['section2']
handler.help = ['زخرفه1 <نص>']
handler.desc = 'تحويل النص لخط عريض'
export default handler
