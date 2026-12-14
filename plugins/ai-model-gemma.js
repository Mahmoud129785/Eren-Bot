// plugins/ai-model-gemma.js — القسم 9: AI شات — موديل gemma لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['gemma', 'جيما'],
    desc: 'شات Gemma',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Gemma'), line('اكتب سؤالك'), quote(`${c.prefix}gemma ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'gemma', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Gemma'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
