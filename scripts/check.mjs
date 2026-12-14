// ⌗╏ scripts/check.mjs ┈ offline smoke test: every plugin and core module must import without error.
// It does NOT connect to WhatsApp. Run: npm run check
import '../core/env.js'
import '../core/baileys-compat.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)
global.opts = {}
global.__filename = (u = import.meta.url) => fileURLToPath(u)
global.__dirname = (u) => path.dirname(fileURLToPath(u))
global.db = { data: { users: {}, chats: {}, settings: {}, lids: {} } }
await import('../Johan_Settings.js')
await import('../Johan_Config.js')

let bad = 0, ok = 0
const files = [
  ...fs.readdirSync('core').filter((f) => f.endsWith('.js')).map((f) => path.join('core', f)),
  'handler.js',
  ...fs.readdirSync('plugins').filter((f) => f.endsWith('.js')).map((f) => path.join('plugins', f)),
]
for (const f of files) {
  try {
    const mod = await import(pathToFileURL(path.join(root, f)).href)
    if (f.startsWith('plugins')) {
      const p = mod.default
      if (p && typeof p !== 'function' && !p.all && !p.before) throw new Error('plugin default export is not a function')
    }
    ok++
  } catch (e) {
    bad++
    console.log('FAIL', f, '->', String(e?.message || e).split('\n')[0])
  }
}
console.log(`\nchecked ${files.length} files: ${ok} ok, ${bad} failed`)
process.exit(bad ? 1 : 0)
