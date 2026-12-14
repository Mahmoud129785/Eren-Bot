// menu check: every command name shown in the ق*.js menus must be accepted by some plugin (directly or via core/aliases.js)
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
await import('../Johan_Settings.js'); await import('../Johan_Config.js')
const { ALIASES } = await import('../core/aliases.js')
const plugins = []
for (const f of fs.readdirSync('plugins').filter((f) => f.endsWith('.js'))) {
  try { const p = (await import(pathToFileURL(path.join(root, 'plugins', f)).href)).default; if (p?.command) plugins.push([f, p.command]) } catch {}
}
const accepts = (c) => plugins.filter(([f0, pc]) => f0 !== '$.js').filter(([, pc]) => pc instanceof RegExp ? pc.test(c) : Array.isArray(pc) ? pc.some((x) => x instanceof RegExp ? x.test(c) : x === c) : pc === c).map(([f]) => f)
let bad = 0, total = 0
for (let i = 1; i <= 22; i++) {
  const t = fs.readFileSync(`plugins/ق${i}.js`, 'utf8')
  for (const m of t.matchAll(/^\*⌗╏([^\n]*?)\*\n> /gm)) {
    let n = m[1].replace(/\u0640/g, '').replace(/^\./, '').toLowerCase()
    if (!n || /[${]/.test(n) || n.includes('𝗍')) continue
    total++
    const al = ALIASES[n]; const real = al ? al.to : n
    const who = accepts(real)
    const lat = /[a-z\u1D00-\u1FFF\u{1D400}-\u{1D7FF}]/iu.test(m[1].replace(/\u0640/g, ''))
    if (!who.length || lat) { bad++; console.log(`ق${i}: "${n}" ->`, real, who.length ? `[${who[0]}] LATIN?` : 'NO HANDLER') }
  }
}
console.log(`menu names: ${total}, problems: ${bad}`)
process.exit(0)
