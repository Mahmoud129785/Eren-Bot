// plugins/ai-model-glm53.js — القسم 9: AI شات — موديل glm53 لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['glm53', 'جي-ال-ام53'],
    desc: 'شات GLM-5.3',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('GLM-5.3'), line('اكتب سؤالك'), quote(`${c.prefix}glm53 ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'glm53', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('GLM-5.3'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
