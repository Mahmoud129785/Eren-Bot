// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/errlog.js')).catch(() => {}) } catch {}
// تسجيل الأخطاء في ملف بدل طباعتها في الكونسول
// لعرض الأخطاء في الكونسول شغّل البوت مع DEBUG_ERRORS=true
import fs from 'fs'
import path from 'path'
import util from 'util'
import { fileURLToPath } from 'url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'logs')
const file = path.join(dir, 'errors.log')
const MAX = 2 * 1024 * 1024
let ready = false
let lastKey = '', lastAt = 0

function ensure() {
  if (ready) return
  try { fs.mkdirSync(dir, { recursive: true }); ready = true } catch { }
}

export function logError(tag, ...args) {
  try {
    const text = args.map(a => (a instanceof Error ? (a.stack || a.message) : typeof a === 'string' ? a : util.inspect(a, { depth: 2, breakLength: 160 }))).join(' ')
    const key = tag + text.slice(0, 200)
    const now = Date.now()
    if (key === lastKey && now - lastAt < 2000) return // امنع تكرار نفس الخطأ المتتالي
    lastKey = key; lastAt = now
    if (process.env.DEBUG_ERRORS === 'true') { process.stderr.write(`[${tag}] ${text}\n`); return }
    ensure()
    try { if (fs.existsSync(file) && fs.statSync(file).size > MAX) fs.renameSync(file, file + '.old') } catch { }
    fs.appendFileSync(file, `[${new Date().toISOString()}] [${tag}] ${text}\n`)
  } catch { }
}

export default logError
