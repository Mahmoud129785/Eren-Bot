// ═══════════════════════════════════════════════════════════
//  plugins/ق09-ai-شات.js — القسم 9: AI شات (15 موديل من الـAPI)
// ═══════════════════════════════════════════════════════════
import { apiGet, frame, line, quote, title, AI_MODELS } from './_eren.js'

const MODEL_IDS = AI_MODELS.map(([id]) => id)

const commands = [
  {
    command: ['ai', 'chat'],
    desc: 'شات مع AI (الموديل المختار)',
    run: async (c) => {
      if (!c.text) return c.reply(frame([title('AI شات'), line('اكتب سؤالك'), quote(`${c.prefix}ذكاء اكتب لي جملة ترحيب`), quote(`${c.prefix}موديلات`)]))
      const u = global.db?.data?.users?.[c.m.sender] || {}
      const model = MODEL_IDS.includes(u.aiModel) ? u.aiModel : 'std'
      await c.react('🪽').catch(() => {})
      const r = await apiGet('/ai-chat/chat', { model, prompt: c.text, session: `eren-${String(c.m.sender).split('@')[0]}` })
      const answer = r.answer || r.result || r.response || r.message || JSON.stringify(r).slice(0, 1500)
      await c.reply(frame([title(`${model}`), line(String(answer).slice(0, 3000))]))
    },
  }
]

export const section = 8
export default { section, commands }
