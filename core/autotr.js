// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/autotr.js')).catch(() => {}) } catch {}
// core/autotr.js — Arabic mode line translator. English output is never touched.
// For users whose language is 'ar', every outgoing line that starts with the ⌗╏ prefix
// is looked up in assets/ar-lines.json (exact line, or a pattern with {1}, {2} placeholders).
import { AsyncLocalStorage } from 'async_hooks'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { langOf } from './i18n.js'

export const trStore = new AsyncLocalStorage()
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/ar-lines.json')
let exact = new Map(), pats = [], mtime = 0, checked = 0

function load() {
  const now = Date.now()
  if (now - checked < 5000 && mtime) return
  checked = now
  try {
    const st = fs.statSync(FILE)
    if (st.mtimeMs === mtime) return
    const o = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    const ex = new Map(), ps = []
    for (const [k, v] of Object.entries(o)) {
      if (!v) continue
      if (/\{\d+\}/.test(k)) {
        const re = new RegExp('^' + k.split(/(\{\d+\})/).map((p) => (/^\{\d+\}$/.test(p) ? '(.*?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$', 's')
        ps.push({ re, ar: v, n: k.length })
      } else ex.set(k, v)
    }
    ps.sort((a, b) => b.n - a.n)
    exact = ex; pats = ps; mtime = st.mtimeMs
  } catch { mtime = mtime || 1 }
}

export function localizeText(text, jid) {
  try {
    if (typeof text !== 'string' || !text.includes('⌗╏')) return text
    jid = jid || trStore.getStore()?.jid
    if (!jid || langOf(jid) !== 'ar') return text
    load()
    return text.split('\n').map((line) => {
      const i = line.indexOf('⌗╏')
      if (i < 0) return line
      const pre = line.slice(0, i + 2)
      const rest = line.slice(i + 2)
      const mt = rest.match(/^([\s\S]*?)(\**\s*)$/)
      const body = mt[1].trim(), tail = mt[2]
      const hit = exact.get(body)
      if (hit !== undefined) return pre + hit + tail
      for (const p of pats) {
        const mm = body.match(p.re)
        if (mm) return pre + p.ar.replace(/\{(\d+)\}/g, (_, n) => mm[n] ?? '') + tail
      }
      return line
    }).join('\n')
  } catch { return text }
}

export function localizeContent(c) {
  try {
    if (!c || typeof c !== 'object' || Buffer.isBuffer(c)) return c
    const keys = ['text', 'caption', 'footer'].filter((k) => typeof c[k] === 'string' && c[k].includes('⌗╏'))
    if (!keys.length) return c
    const jid = trStore.getStore()?.jid
    if (!jid || langOf(jid) !== 'ar') return c
    const o = { ...c }
    for (const k of keys) o[k] = localizeText(c[k], jid)
    return o
  } catch { return c }
}

globalThis.__localizeText = localizeText
