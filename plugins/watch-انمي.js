// ═══════════════════════════════════════════════════════════
//  plugins/ق07-المشاهدة.js — القسم 7: المشاهدة (أفلام/مسلسلات/أنمي/مانجا/مانهوا)
//  كله من /api/download/witcher
// ═══════════════════════════════════════════════════════════
import { apiGet, frame, line, quote, title } from './_eren.js';

const commands = [
  {
    command: ['انمي', 'anime'],
    desc: 'بحث أنمي',
    run: async (c) => {
      if (!c.text) return c.reply(frame([line('اكتب اسم الأنمي'), quote(`${c.prefix}انمي one piece`)]))
      const r = await apiGet('/download/witcher', { stage: 'search', q: c.text, hits: 8 })
      const list = (r.results || r.items || []).slice(0, 8)
      if (!list.length) return c.reply(frame([line('مفيش نتائج')]))
      await c.reply(frame([title('أنمي'), ...list.map((a, i) => line(`${i + 1}. ${String(a.name || a.title || '').slice(0, 45)}`)), quote(`${c.prefix}حلقات <الاسم>`)]))
    },
  }
]

export const section = 6
export default { section, commands }
