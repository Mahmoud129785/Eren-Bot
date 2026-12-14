// plugins/ai-model-llama31.js — القسم 9: AI شات — موديل llama31 لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['llama31', 'لاما2'],
    desc: 'شات Llama 3.1',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Llama 3.1'), line('اكتب سؤالك'), quote(`${c.prefix}llama31 ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'llama31', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Llama 3.1'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
