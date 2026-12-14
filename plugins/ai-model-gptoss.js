// plugins/ai-model-gptoss.js — القسم 9: AI شات — موديل gptoss لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['gptoss', 'جي-بي-تي-اوس'],
    desc: 'شات GPT-OSS',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('GPT-OSS'), line('اكتب سؤالك'), quote(`${c.prefix}gptoss ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'gptoss', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('GPT-OSS'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
