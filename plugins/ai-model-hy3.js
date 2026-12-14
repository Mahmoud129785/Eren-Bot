// plugins/ai-model-hy3.js — القسم 9: AI شات — موديل hy3 لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['hy3', 'تينسنت'],
    desc: 'شات Hunyuan 3',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Hunyuan 3'), line('اكتب سؤالك'), quote(`${c.prefix}hy3 ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'hy3', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Hunyuan 3'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
