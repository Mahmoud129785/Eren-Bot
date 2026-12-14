// plugins/ai-model-gpt6.js — القسم 9: AI شات — موديل gpt6 لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['gpt6', 'جي-بي-تي-6'],
    desc: 'شات GPT-6',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('GPT-6'), line('اكتب سؤالك'), quote(`${c.prefix}gpt6 ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'gpt6', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('GPT-6'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
