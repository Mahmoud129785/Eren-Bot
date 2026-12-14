// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/deco.js')).catch(() => {}) } catch {}
// Shared helper: wraps plain usage / error / status text in the bot's menu style
// (divider, ⌗╏ marker, styled latin words, quote line for examples).
const DIV = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
// السطر الثابت أسفل كل رسالة
const FOOT = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
export const footer = FOOT
export const hasFooter = (t) => /ᥱꭇᥱᥒ/.test(String(t ?? ''))
const F = { a:'ᥲ',b:'ᑲ',c:'ᥴ',d:'ժ',e:'ᥱ',f:'𝖿',g:'𝗀',h:'һ',i:'𝗂',j:'ȷ',k:'ƙ',l:'ᥣ',m:'m',n:'ᥒ',o:'᥆',p:'ρ',q:'𝗊',r:'ꭇ',s:'᥉',t:'𝗍',u:'ᥙ',v:'᥎',w:'ᥕ',x:'x',y:'ᥡ',z:'z' }
export const styled = (s) => String(s).replace(/[a-z]/gi, (c) => F[c.toLowerCase()] || c)
// idempotent single-line formatter: strips any existing markers/stars first, never emits empty marker lines
const strip = (t) => String(t).replace(/\u200f|\u200e/g, '').replace(/⌗╏/g, '').replace(/\*/g, '').trim()
export function decoLine(l) {
  const raw = String(l ?? '')
  if (/┈ ─꯭─┈/.test(raw)) return raw
  const q = /^\s*>\s?/.test(raw)
  const inner = strip(q ? raw.replace(/^\s*>\s?/, '') : raw)
  if (!inner) return ''
  return `${q ? '> ' : ''}*⌗╏${inner}*`
}
export function normalize(text) {
  const out = []
  for (const l of String(text).split('\n')) {
    if (/⌗╏/.test(l) && !/┈ ─꯭─┈/.test(l)) {
      const rtl = /^\u200f/.test(l) ? '\u200f' : ''
      const d = decoLine(l)
      if (d) out.push(rtl + d)
      continue
    }
    out.push(l)
  }
  let res = out.join('\n').replace(/\n{3,}/g, '\n\n')
  if (/┈ ─꯭─┈/.test(res) && !hasFooter(res)) {
    const lines = res.split('\n')
    let idx = -1
    for (let i = lines.length - 1; i >= 0; i--) if (/┈ ─꯭─┈/.test(lines[i])) { idx = i; break }
    if (idx > 0) { lines.splice(idx, 0, FOOT); res = lines.join('\n') }
  }
  return res
}
export const isDecorated = (t) => /⌗╏|┈ ─꯭─┈/.test(String(t))
const isExample = (l) => /(^|\s)[.!#\/][^\s.]/.test(l) || /مثال|example/i.test(l)

// tatweel (kashida) on Arabic words, like the menus: "اسم" -> "اســم". Only inside Arabic words of 3+ letters.
const NOJOIN = new Set('اأإآدذرزوؤةءى'.split(''))
const AR = /^[\u0621-\u063A\u0641-\u064A]+$/
export function tatweel(word) {
  if (!AR.test(word) || word.length < 3) return word
  const mid = Math.ceil(word.length / 2) - 1
  const order = []
  for (let d = 0; d < word.length; d++) { if (mid - d >= 1) order.push(mid - d); if (mid + d <= word.length - 2 && d) order.push(mid + d) }
  for (const i of order) if (!NOJOIN.has(word[i]) && i < word.length - 1) return word.slice(0, i + 1) + '\u0640\u0640' + word.slice(i + 1)
  return word
}
;
// deco('اكتب اسم الفيلم\nمثال: .افلام naruto')
export function deco(text) {
  const raw = String(text ?? '').trim()
  if (!raw) return raw
  if (isDecorated(raw)) return normalize(raw)
  const lines = raw.split('\n').map((l) => l.replace(/[*_`~]/g, '').replace(/^[\s>\u200f\u200e️֎╎📌⚠🔍❌✖✅💡•\-–]+/u, '').trim()).filter(Boolean)
  const out = lines.flatMap((l) => {
    const mm = l.match(/^([^:.!#\/]{2,40}):\s*([.!#\/]\S.*)$/)
    if (mm) return [`*⌗╏${mm[1]}*`, `> *⌗╏${mm[2]}*`]
    if (isExample(l)) return [`> *⌗╏${l}*`]
    // keep commands/links/paths/numbers intact; style only plain latin words
    return [`*⌗╏${l.split(/(\s+)/).map((w) => (/^[A-Za-z]+$/.test(w) ? styled(w) : w)).join('')}*`]
  })
  const body = out.join('\n')
  return `${DIV}\n${hasFooter(body) ? body : `${body}\n${FOOT}`}\n${DIV}`
}
export const usage = (cmd, args, example) => deco([`استخدم الأمر هكذا`, `${cmd} ${args}`.trim(), example ? `مثال: ${example}` : ''].filter(Boolean).join('\n'))
export default deco
