// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('../../core/eren-follow.js').then((m) => m.followSoon('core/eren-style.js')).catch(() => {}) } catch {}
// lib/eren-style.js
// 𝐑𝐈𝐕𝐀 𝐁𝐎𝐓 - shared decoration helpers (separator ⎔━═━ ╃━╷🍁╵━╄ ━═━⎔ , line marker ⌗╏)

export const SEP = '*⎔━═━ ╃━╷🍁╵━╄ ━═━⎔*'
export const MARK = '⌗╏'
export const FOOT = '> *⦂ 𝐌𝐀𝐃𝐄 𝐁𝐘 ⥃ ╵𝐑𝐈𝐕𝐀╷*'
export const ORN = ['𝆺 ๋•', 'ꘓ͟', '๋᪶᪲', '✮', '᭗', '➷', '⭑݂', 'ೇ', '⇣𐇽', '࣪ ࣭', '𝄞𝅄᮫۪']

const NO_JOIN = new Set('ادذرزوةءأإآؤىئ'.split(''))
const AR = /[\u0621-\u064A]/

// تطويل عربي حتمي: ٣ تطويلات قبل آخر حرف في الكلمة (تنزيـــل، يوتيـــوب، مــن)
// لو الحرف اللي قبل الأخير لا يتصل، نرجع لأقرب حرف متصل قبله (كــاب، فيسبـــوك)
function stretchWord(w) {
  const chars = [...w]
  const n = chars.length
  if (n < 2) return w
  let pos = -1
  for (let i = n - 2; i >= 0; i--) {
    if (!NO_JOIN.has(chars[i])) { pos = i; break }
  }
  if (pos === -1) return w
  chars.splice(pos + 1, 0, 'ـ'.repeat(n === 2 ? 2 : 3))
  return chars.join('')
}

// يزيل أي تطويل سابق ثم يعيد التطويل (idempotent)
export function stretch(text) {
  return String(text).replace(/\u0640/g, '').replace(/[\u0621-\u064A]{2,}/g, stretchWord)
}

// ما يجب ألا يُمس: كود، روابط، إيميلات، منشنات، أوامر (.امر)، أرقام
const PROTECT_RE = /(```[\s\S]*?```|`[^`\n]*`|(?:https?:\/\/|www\.)[^\s]+|\S+@\S+|@[\w\u0621-\u064A.+-]+|\.[\u0621-\u064Aa-zA-Z][\w\u0621-\u064A-]*|[\d\u0660-\u0669][\d\u0660-\u0669.,:\/%+×*-]*)/g

// تطويل تلقائي لكل نص صادر (نفس قاعدة القائمة الرئيسية)
export function autoStretch(text) {
  const src = String(text)
  if (!AR.test(src)) return src
  const parts = src.split(PROTECT_RE)
  for (let i = 0; i < parts.length; i += 2) parts[i] = stretch(parts[i])
  return parts.join('')
}

// سطر عرض واحد
export const line = (t) => `*${MARK} ${String(t).replace(/\*/g, '＊').trim()}*`

// صندوق كامل: فاصل - عنوان القسم - فاصل - الصفوف - فاصل - توقيع
export function riva(section, lines = [], emoji = '🍁') {
  const body = []
  for (const l of [].concat(lines)) {
    if (l === '---') { body.push(SEP, SEP); continue }
    for (const row of String(l).split('\n')) {
      const t = row.trim()
      if (t) body.push(line(t))
    }
  }
  return [
    SEP,
    line('أنـا اسـمـي ❮ 𝐑𝐈𝐕𝐀 𝐁𝐎𝐓 ❯'),
    line('انـا خـادم الـسـيـد 𝐑𝐈𝐕𝐀'),
    line('قـبـل كـل امـر ضـع ❮ . ❯'),
    SEP,
    line(`${emoji} ${section}`),
    SEP,
    ...body,
    SEP,
    FOOT
  ].join('\n')
}

// رسالة قصيرة بدون ترويسة (للأخطاء والاستخدام)
export function note(title, lines = [], emoji = '🍁') {
  return [SEP, line(`${emoji} ${title}`), ...[].concat(lines).filter(Boolean).map(line), SEP, FOOT].join('\n')
}


// تطويل أوامر القوائم للعرض فقط: يمس ما بين ˼ ... ˹ فقط
// القاعدة: لا تطويل على آخر حرف في الكلمة، ولا داخل الأسماء اللاتينية (Flux تبقى Flux)
export function styleCmds(text) {
  return String(text).replace(/˼([^˹]*)˹/g, (m, inner) => '˼' + stretch(inner) + '˹')
}
export const EREN = riva

export default { SEP, MARK, FOOT, ORN, stretch, autoStretch, styleCmds, line, riva, note, EREN }
