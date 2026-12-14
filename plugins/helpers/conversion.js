// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('../../core/eren-follow.js').then((m) => m.followSoon('core/eren-conv.js')).catch(() => {}) } catch {}
// core/eren-conv.js — زخرفة قسم التحويل + حماية من رسالة الخطأ العامة

export const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
export const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'

export const line = (t) => `*⌗╏${t}*`
export const box = (lines) => [D, ...lines.map(line), D, F].join('\n')

export const safe = (name, fn) => {
  const wrapped = async (m, ctx) => {
    try {
      return await fn(m, ctx)
    } catch (e) {
      const msg = String((e && e.message) || e || 'خطأ غير معروف').slice(0, 160)
      console.error(`[ق5:${name}]`, (e && e.stack) || e)
      try {
        if (m && typeof m.reply === 'function') await m.reply(box([`الأمر .${name} وقف عند:`, msg]))
      } catch (e2) {
        console.error(`[ق5:${name}:reply]`, (e2 && e2.message) || e2)
      }
    }
  }
  for (const k of Object.keys(fn || {})) { try { wrapped[k] = fn[k] } catch {} }
  return wrapped
}

export default { D, F, line, box, safe }
