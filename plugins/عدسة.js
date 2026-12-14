// plugins/عدسة.js — .عدسة (لنس): بحث بينتريست بصورة، بيرد على الصورة اللي بترد عليها.
// بيرجّع البنّات المتشابهة بصورها وروابطها، ومقسّم صفحات، وكل الاتصالات من core/pinterest.js.
import crypto from 'node:crypto'
import { frame, line, quote, title } from './_eren.js'
import { pinterest } from '../core/pinterest.js'
import { sendInteractive, quickReply } from './helpers/interactive.js'

const TTL = 15 * 60 * 1000
const PER_PAGE = 6
const FETCH = 24
const sessions = new Map() // code -> { pins, at }

const newCode = () => crypto.randomBytes(3).toString('hex')
const prune = () => { const now = Date.now(); for (const [k, v] of sessions) if (now - v.at > TTL) sessions.delete(k) }

export function parseInput(raw) {
  let rest = String(raw || '')
  const out = {}
  rest = rest.replace(/#([0-9a-f]{6})\b/i, (_, v) => { out.code = v.toLowerCase(); return '' })
  rest = rest.replace(/(?:صفحة|page)\s*[=:]?\s*(\d{1,3})/i, (_, v) => { out.page = Number(v); return '' })
  rest = rest.replace(/ص\s*(\d{1,3})/, (_, v) => { out.page = Number(v); return '' })
  out.text = rest.replace(/\s+/g, ' ').trim()
  return out
}

async function imageOf(m) {
  const q = m.quoted ? m.quoted : m
  const mime = String((q.msg || q).mimetype || '')
  if (!mime.startsWith('image/')) return null
  try { return await q.download() } catch { return null }
}

const pinTitle = (p) => String(p.title || p.description || '').slice(0, 70).replace(/\s+/g, ' ').trim()
const pinLink = (p) => p.url || (p.id ? `https://www.pinterest.com/pin/${p.id}/` : '')

function pageText(pins, page, pages) {
  const slice = pins.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const rows = slice.map((p, i) => {
    const n = (page - 1) * PER_PAGE + i + 1
    const t = pinTitle(p) || 'بــدون عنــوان'
    return [line(`${n}. ${t}`), quote(pinLink(p))]
  })
  return frame([
    title('بحث بينتريست بالصورة'),
    line(`النتــائج: ${pins.length}`),
    line(`الصفحــة ${page} من ${pages}`),
    ...rows.flat(),
  ])
}

async function sendPage(conn, m, code, pins, page) {
  const pages = Math.max(1, Math.ceil(pins.length / PER_PAGE))
  const slice = pins.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  // صور الصفحة (٣ بحد أقصى) مع العنوان والرابط في الكابشن
  for (const p of slice.slice(0, 3)) {
    if (!p.image) continue
    try {
      await conn.sendMessage(m.chat, {
        image: { url: p.image },
        caption: frame([title(pinTitle(p) || 'بين'), quote(pinLink(p))]),
      }, { quoted: m })
    } catch { /* صورة فشلت، الباقي بيكفي */ }
  }
  const buttons = []
  if (page < pages) buttons.push(quickReply('الصفحة التالية', `.عدسة #${code} ص${page + 1}`))
  if (page > 1) buttons.push(quickReply('الصفحة السابقة', `.عدسة #${code} ص${page - 1}`))
  await sendInteractive(conn, m.chat, {
    text: pageText(pins, page, pages),
    buttons,
    quoted: m,
  })
}

let handler = async (m, { conn, text = '', command = 'عدسة', usedPrefix = '.' }) => {
  const input = parseInput(text)

  // صفحة تانية من نتيجة محفوظة
  if (input.code) {
    prune()
    const hit = sessions.get(input.code)
    if (!hit) {
      return conn.sendMessage(m.chat, { text: frame([title('بحث بينتريست بالصورة'), line('النتيجة دي انتهت، ابعت الصورة تاني')]) }, { quoted: m })
    }
    return sendPage(conn, m, input.code, hit.pins, Math.min(Math.max(1, input.page || 1), Math.max(1, Math.ceil(hit.pins.length / PER_PAGE))))
  }

  const buf = await imageOf(m)
  if (!buf) {
    return conn.sendMessage(m.chat, {
      text: frame([
        title('بحث بينتريست بالصورة'),
        line('اعمل ريبلــاي على صورة واكتب الأمر'),
        quote(`${usedPrefix}${command}`),
        line('بيرجّعلك بنّات شبهها بصورها وروابطها'),
      ]),
    }, { quoted: m })
  }

  await conn.sendMessage(m.chat, { react: { text: '\u{1FABD}', key: m.key } }).catch(() => {})
  try {
    const r = await pinterest.lensSearch(buf, { page_size: FETCH })
    const pins = (r.results || []).filter((p) => p && (p.image || p.video))
    if (!pins.length) {
      return conn.sendMessage(m.chat, { text: frame([title('بحث بينتريست بالصورة'), line('مفيش نتائج شبه الصورة دي')]) }, { quoted: m })
    }
    prune()
    const code = newCode()
    sessions.set(code, { pins, at: Date.now() })
    await sendPage(conn, m, code, pins, 1)
  } catch (e) {
    await conn.sendMessage(m.chat, { text: frame([title('بحث بينتريست بالصورة'), line('حصلت مشكلة وأنا ببحث، جرب تاني')]) }, { quoted: m })
  }
  return true
}

handler.help = ['عدسة (ريبلــاي على صورة)']
handler.tags = ['search']
handler.command = /^(عدسة|لنس|lens|بحث-صورة)$/i
export default handler
