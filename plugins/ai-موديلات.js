// ═══════════════════════════════════════════════════════════
//  plugins/ق09-ai-شات.js — القسم 9: AI شات (15 موديل من الـAPI)
// ═══════════════════════════════════════════════════════════
import { frame, line, quote, title, AI_MODELS } from './_eren.js';

const MODEL_IDS = AI_MODELS.map(([id]) => id)

const commands = [
  {
    command: ['موديلات', 'models'],
    desc: 'الـ15 موديل',
    run: async (c) => {
      const u = global.db?.data?.users?.[c.m.sender] || {}
      await c.reply(frame([title('الموديلات'), ...AI_MODELS.map(([id, ar], i) => line(`${i + 1}. ${ar} — ${id}${u.aiModel === id ? ' ←' : ''}`)), quote(`${c.prefix}موديل <الاسم أو الرقم>`)]))
    },
  }
]

export const section = 8
export default { section, commands }
