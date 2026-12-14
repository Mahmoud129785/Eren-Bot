// plugins/ai-model-claude.js — القسم 9: AI شات — موديل claude لوحده
import { apiGet, frame, line, quote, title } from './_eren.js'

const commands = [
  {
    command: ['claude', 'كلود'],
    desc: 'شات Claude',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('Claude'), line('اكتب سؤالك'), quote(`${c.prefix}claude ازيك`)]))
      await c.react('\u{1FABD}').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model: 'claude', prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title('Claude'), line(String(answer).slice(0, 3000))]))
    },
  },
]

export const section = 8
export default { section, commands }
