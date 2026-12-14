// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/import.js')).catch(() => {}) } catch {}
import Helper from './helper.js'
export default async function importFile(file) {
  const modulePath = Helper.__filename(file)
  const loaded = await import(`${modulePath}?id=${Date.now()}`)
  return loaded && 'default' in loaded ? loaded.default : loaded
}
