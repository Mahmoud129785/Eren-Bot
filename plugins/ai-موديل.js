// ═══════════════════════════════════════════════════════════
//  plugins/ق09-ai-شات.js — القسم 9: AI شات (15 موديل من الـAPI)
// ═══════════════════════════════════════════════════════════
import { frame, line, quote, AI_MODELS } from './_eren.js';

const MODEL_IDS = AI_MODELS.map(([id]) => id)

const commands = [
  {
    command: ['موديل', 'model', 'setmodel'],
    desc: 'اختار الموديل',
    run: async (c) => {
      const want = String(c.text || '').trim().toLowerCase()
      if (!want) return c.reply(frame([line('اكتب اسم الموديل أو رقمه'), quote(`${c.prefix}موديلات`)]))
      const byIndex = Number(want) > 0 ? AI_MODELS[Number(want) - 1]?.[0] : null
      const id = byIndex || (MODEL_IDS.includes(want) ? want : null)
      if (!id) return c.reply(frame([line('موديل مش موجود'), quote(`${c.prefix}موديلات`)]))
      const u = global.db?.data?.users?.[c.m.sender]
      if (u) u.aiModel = id
      await c.reply(frame([line(`الموديل بقى: ${id}`)]))
    },
  }
]

export const section = 8
export default { section, commands }
