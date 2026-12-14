// ═══════════════════════════════════════════════════════════
//  plugins/ق07-المشاهدة.js — القسم 7: المشاهدة (أفلام/مسلسلات/أنمي/مانجا/مانهوا)
//  كله من /api/download/witcher
// ═══════════════════════════════════════════════════════════
import { apiGet, frame, line, title } from './_eren.js';

const commands = [
  {
    command: ['حلقات', 'episodes'],
    desc: 'حلقات أنمي',
    run: async (c) => {
      if (!c.text) return c.reply(frame([line('اكتب اسم الأنمي بالظبط زي نتائج البحث')]))
      const r = await apiGet('/download/witcher', { stage: 'series', name: c.text })
      const eps = (r.episodes || []).slice(0, 12)
      await c.reply(frame([title(String(r.name || c.text).slice(0, 45)), line(`الحلقات: ${(r.episodes || []).length}`), ...eps.map((e, i) => line(`${i + 1}. ${e.id || e.ep || e.number || ''}`))]))
    },
  }
]

export const section = 6
export default { section, commands }
