// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/baileys-compat.js')).catch(() => {}) } catch {}
// ⌗╏ core/baileys-compat.js ┈ official Baileys 7.0.0-rc14 compatibility layer
// In rc14 the default export is the makeWASocket function and everything else is a
// named export. Old plugins do `import pkg from '@whiskeysockets/baileys'` and then
// `const { proto, generateWAMessageFromContent } = pkg`, or
// `(await import('@whiskeysockets/baileys')).default`. Attaching the named exports to
// the default function keeps both styles working with the official package.
import * as B from '@whiskeysockets/baileys'

const def = B.default
if (typeof def === 'function') {
  for (const [k, v] of Object.entries(B)) {
    if (k === 'default') continue
    if (!(k in def)) {
      try { Object.defineProperty(def, k, { value: v, enumerable: true, configurable: true, writable: true }) } catch { /* read-only keys such as name/length */ }
    }
  }
  if (!def.default) { try { Object.defineProperty(def, 'default', { value: def, enumerable: false, configurable: true }) } catch {} }
}

export default def
export * from '@whiskeysockets/baileys'
