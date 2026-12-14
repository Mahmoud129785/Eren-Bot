// ═══════════════════════════════════════════════════════════
//  plugins/ق09-ai-شات.js — القسم 9: AI شات (15 موديل من الـAPI)
// ═══════════════════════════════════════════════════════════
import { apiGet, frame, line, quote, title, AI_MODELS } from './_eren.js'

const MODEL_IDS = AI_MODELS.map(([id]) => id)

const commands = [
  {
    command: ['ذكاء-صور', 'vision'],
    desc: 'AI يشوف صورة (الموديلات اللي بتشوف)',
    run: async (c) => {
      const q = c.m.quoted || c.m
      const imgUrl = c.text.match(/https?:\/\/\S+/) ? c.text.match(/https?:\/\/\S+/)[0] : ''
      if (!imgUrl) return c.reply(frame([line('ابعت صورة مع الأمر أو اكتب رابط صورة'), quote(`${c.prefix}ذكاء-صور <رابط>`)]))
      const r = await apiGet('/ai-chat/chat', { model: 'gpt', prompt: c.text.replace(imgUrl, '').trim() || 'وصف الصورة', image: imgUrl })
      const answer = r.answer || r.result || r.response || JSON.stringify(r).slice(0, 1200)
      await c.reply(frame([title('رؤية'), line(String(answer).slice(0, 3000))]))
    },
  }
]

export const section = 8
export default { section, commands }
