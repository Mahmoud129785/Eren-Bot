// plugins/ai-model-llama33.js — القسم 9: AI شات — موديل llama33 لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['llama33', 'لاما1'],
    desc: 'شات Llama 3.3',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Llama 3.3'), line('اكتب سؤالك'), quote(`${c.prefix}llama33 ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'llama33', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Llama 3.3'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
