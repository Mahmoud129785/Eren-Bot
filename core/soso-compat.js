// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/soso-compat.js')).catch(() => {}) } catch {}
// ═══════════════════════════════════════════════════════════
//  core/soso-compat.js — جسر بين بلوجنات سوسو (HULK/Naruto) ونواة ايرين
//  شغلتين بس:
//   1) زخرفة: نشيل زخرفة سوسو من نص الرسالة ونحط زخرفة كانيكي (ايرين)
//   2) توافق: نكمّل أي متغير/دالة عامة البلوجنات بتدور عليها
//  كل رسالة خارجة من أي بلوجن بتعدي من restyle() قبل ما تتبعت.
// ═══════════════════════════════════════════════════════════
import deco from './deco.js'

export const DIV = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
export const FOOT = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'

const hasErenDeco = (t) => /┈ ─꯭─┈/.test(String(t ?? ''))

// ── إيموجي واحد بس مسموح: الجناح 🪽 ──────────────────────
const WING = '\u{1FABD}'
const EMOJI_TEST = /\p{Extended_Pictographic}/u
const EMOJI_ALL = /\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]?/gu
export function stripEmoji(text) {
  const s = String(text ?? '')
  if (!EMOJI_TEST.test(s)) return s
  return s.replace(EMOJI_ALL, (m) => (m.startsWith(WING) ? WING : '')).replace(/\uFE0F/g, '')
}
const LETTER = /[\p{L}\p{N}]/u
// ماركرز سوسو في أول السطر
const LEAD_MARKS = /^[\s>*_~`「」『』❪❫〘〙┇↞↶↷〄❖˼˹⧉⊏⊐⊰⊱⟢⫸⫷•·]+/u

// شيل أسطر الزخرفة: أي سطر معظمه رموز/إيموجي (أقل من 15% حروف أو أرقام)
export function stripSoso(text) {
  const out = []
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.replace(/\s+$/, '')
    const core = line.replace(/\s+/g, '')
    if (!core) { out.push(''); continue }
    if (core.length >= 3) {
      let letters = 0
      for (const ch of core) if (LETTER.test(ch)) letters += 1
      if (letters / core.length < 0.15) continue
    }
    out.push(line.replace(LEAD_MARKS, '').replace(/\s+$/, ''))
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

// نص عادي بدون أي رموز زخرفة؟ → نروح على الزخرفة مباشرة (أسرع مسار)
const PLAIN = /^[\p{L}\p{N}\s*_.,:;!?'"()\[\]<>@\/#%+\-=|\n،؛؟…«»]+$/u

// الزخرفة النهائية: قصير → زخرفة كانيكي بالماركرز، طويل → إطار + فوتر
export function restyle(text) {
  const t = stripEmoji(String(text ?? ''))
  if (!t.trim()) return t
  if (hasErenDeco(t) || t.includes('MADE BY') || t.includes(FOOT)) {
    return t
  }
  const clean = PLAIN.test(t) ? t : stripSoso(t)
  if (!clean) return t
  if (clean.length <= 140 && !clean.includes('\n')) return deco(clean)
  return `${DIV}\n${clean}\n${FOOT}\n${DIV}`
}

// ── تشديد الحروف العربية (تطويل) بقواعد الوصل الحقيقية ──
const TATWEEL = '\u0640'
// حروف ما بتنفعش توصل باللي بعدها، فالتطويل بعدها شكله وحش
const NON_JOINERS = new Set(['ا','أ','إ','آ','د','ذ','ر','ز','و','ؤ','ژ','ة','ء'])
const AR_WORD = /[\u0621-\u064A\u0671-\u06D3]{2,}/g
const SKIP_TOKEN = /^(https?:|www\.|@|#|`|\/|\.|\d|[\u0041-\u024F])/i

function stretchWord(w) {
  const chars = [...w]
  const n = chars.length
  if (n < 3) return w                    // كلمة حرف أو حرفين: ما تتشدش
  if (w.includes(TATWEEL)) return w
  let idx = n - 1                        // نقطة الإدخال: قبل آخر حرف
  // نرجع لورا لحد ما الحرف اللي قبل النقطة يكون من الحروف الموصولة
  while (idx > 2 && NON_JOINERS.has(chars[idx - 1])) idx -= 1
  if (idx < 2 || NON_JOINERS.has(chars[idx - 1])) return w
  const count = idx >= 3 ? 2 : 1
  return chars.slice(0, idx).join('') + TATWEEL.repeat(count) + chars.slice(idx).join('')
}

function stretchToken(tok) {
  if (!tok || SKIP_TOKEN.test(tok)) return tok
  return tok.replace(AR_WORD, stretchWord)
}

export function stretchArabic(text) {
  const s = String(text ?? '')
  if (!/[\u0621-\u064A]/.test(s)) return s
  return s
    .split('\n')
    .map((line) => line.split(/(\s+)/).map((part) => (/^\s+$/.test(part) ? part : stretchToken(part))).join(''))
    .join('\n')
}

// ── توافق ────────────────────────────────────────────────
function installGlobals() {
  if (!global.wait) global.wait = (ms) => new Promise((r) => setTimeout(r, Number(ms) || 1000))
  if (!global.rpg) global.rpg = {}
  if (!global.work) global.work = {}
  if (!global.asmaulhusna) global.asmaulhusna = []
  if (!global.multiplier) global.multiplier = 1
  if (!global.API) {
    global.API = (name, path = '/', query = {}) => {
      const base = (global.APIs?.[name] || 'https://api.vexeldev.bond/api').replace(/\/$/, '')
      const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null)).toString()
      return base + path + (qs ? `?${qs}` : '')
    }
  }
}
installGlobals()

// كل دالة إرسال نص بتعدي من هنا
export function patchConn(conn) {
  if (!conn || conn.__erenPatched) return conn
  const send = typeof conn.sendMessage === 'function' ? conn.sendMessage.bind(conn) : null
  if (!send) return conn
  try { Object.defineProperty(conn, '__erenPatched', { value: true, enumerable: false }) } catch { conn.__erenPatched = true }

  conn.sendMessage = (jid, content, opts) => {
    if (content && typeof content === 'object') {
      for (const k of ['text', 'caption']) {
        if (typeof content[k] === 'string') content[k] = restyle(content[k])
      }
      if (content.text === undefined && content.caption === undefined && typeof content === 'string') content = restyle(content)
    } else if (typeof content === 'string') {
      content = restyle(content)
    }
    return send(jid, content, opts)
  }

  conn.reply = (jid, text, quoted, options = {}) => {
    const { contextInfo, mentions, ...rest } = options || {}
    const payload = { text: restyle(text) }
    if (contextInfo) payload.contextInfo = contextInfo
    if (mentions) payload.mentions = mentions
    return conn.sendMessage(jid, payload, { quoted: quoted || null, ...rest })
  }

  // sendButton القديم: (jid, text, footer, buttons, quoted, options)
  if (typeof conn.sendButton !== 'function') {
    conn.sendButton = async (jid, text, footer, buttons, quoted, options = {}) => {
      const rows = Array.isArray(buttons) ? buttons : []
      const body = [restyle(text), footer ? restyle(footer) : ''].filter(Boolean).join('\n\n')
      if (!rows.length) return conn.sendMessage(jid, { text: body }, { quoted, ...options })
      const list = {
        text: body,
        footer: FOOT,
        title: '',
        buttonText: 'اختر',
        sections: [{ title: 'الأزرار', rows: rows.map((b, i) => ({ title: String(b?.text || b?.buttonText || `خيار ${i + 1}`).slice(0, 24), id: String(b?.id || b?.buttonId || `b${i}`) })) }],
      }
      return conn.sendMessage(jid, list, { quoted, ...options })
    }
  }

  // sendFile: (jid, buffer|url, filename, caption, quoted, options)
  if (typeof conn.sendFile !== 'function') {
    conn.sendFile = async (jid, media, filename = 'file', caption = '', quoted = null, options = {}) => {
      const isUrl = typeof media === 'string' && /^https?:\/\//i.test(media)
      const payload = isUrl ? { url: media } : media
      const name = String(filename || 'file')
      const ext = (name.split('.').pop() || '').toLowerCase()
      const kind = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? 'image' : ['mp4', 'mkv', 'mov'].includes(ext) ? 'video' : ['mp3', 'ogg', 'opus'].includes(ext) ? 'audio' : 'document'
      const body = { [kind]: payload, caption: restyle(caption), fileName: name, mimetype: 'application/octet-stream' }
      if (kind === 'audio') delete body.caption
      return conn.sendMessage(jid, body, { quoted, ...options })
    }
  }
  return conn
}

export function patchM(conn, m) {
  if (!m || m.__erenM) return m
  try { Object.defineProperty(m, '__erenM', { value: true, enumerable: false }) } catch { m.__erenM = true }
  if (typeof m.reply === 'function') {
    const raw = m.reply.bind(m)
    m.reply = (text, chatId, options) => raw(restyle(text), chatId, options)
  }
  if (typeof m.react !== 'function' && conn?.sendMessage) {
    m.react = (emoji) => conn.sendMessage(m.chat, { react: { text: String(emoji), key: m.key } }).catch(() => {})
  }
  if (!m.mentionedJid) m.mentionedJid = []
  return m
}

// نقطة النداء من handler.js قبل تشغيل أي بلوجن
export function hook(conn, m) {
  try { patchConn(conn) } catch {}
  try { patchM(conn, m) } catch {}
  return m
}

export default { hook, restyle, stripSoso, stripEmoji, stretchArabic, patchConn, patchM, DIV, FOOT }
