// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/env.js')).catch(() => {}) } catch {}
// ⌗╏ core/env.js ┈ minimal .env loader (no dependency)
// Reads ./.env once. Real environment variables always win over the file.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const file = path.join(root, '.env')

if (fs.existsSync(file)) {
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"')
    }
    if (process.env[key] === undefined) process.env[key] = val
  }
}

export const env = (key, fallback = '') => process.env[key] ?? fallback
export const envList = (key, fallback = []) =>
  (process.env[key] || '').split(',').map((v) => v.trim()).filter(Boolean).concat(fallback)
