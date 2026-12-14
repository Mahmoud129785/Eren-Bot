// plugins/ai-model-gemini.js — القسم 9: AI شات — موديل gemini لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['gemini', 'جيميني'],
    desc: 'شات Gemini',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Gemini'), line('اكتب سؤالك'), quote(`${c.prefix}gemini ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'gemini', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Gemini'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
