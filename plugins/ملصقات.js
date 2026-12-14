// Api By Johan
// Code By Johan
// Pinterest Sticker Maker - بحث بينتريست محلي + تحويل الصور لملصقات
// global.channel (core/channel.js)

import sharp from 'sharp'
import { pinterest } from '../core/pinterest.js'

const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const NL = String.fromCharCode(10)
const box = (...lines) => TOP + NL + lines.join(NL) + NL + TOP + NL + FOOT
const line = (t) => '*⌗╏' + t + '*'

const UA_MOB = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'

async function pinSearch(query) {
  // المصدر الوحيد لبينتريست: core/pinterest.js
  const r = await pinterest.searchPins(query, { page_size: 25 })
  return (r.results || []).filter((pin) => pin && pin.image)
}

async function fallbackApi(query, count) {
  try {
    const res = await fetch('https://johan-vex-apis.vercel.app/api/search/pinterest?q=' + encodeURIComponent(query) + '&count=' + count, { signal: AbortSignal.timeout(25000) })
    const j = await res.json()
    const out = []
    for (const r of (j?.results || [])) {
      const url = r.image || r.url || r.images?.['736x']?.url || r.thumbnail
      if (url) out.push(url)
    }
    return out
  } catch (e) {
    return []
  }
}

function imageUrl(pin) {
  return pin.image || pin.images?.['736x']?.url || pin.images?.originals?.url || pin.images?.['564x']?.url || ''
}

async function toSticker(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA_MOB, referer: 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(25000) })
  if (!res.ok) throw new Error('dl ' + res.status)
  const buf = Buffer.from(await res.arrayBuffer())
  return await sharp(buf)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88 })
    .toBuffer()
}

let handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!text) {
    return m.reply(box(
      line('طريقـــة الاستخـــدام'),
      line(usedPrefix + command + ' <كلمـــة البحـــث> | <العـــدد>'),
      line('مثــال : ' + usedPrefix + command + ' kiss | 10')
    ))
  }

  let query = text
  let limit = 10
  if (text.includes('|')) {
    const parts = text.split('|')
    query = parts[0].trim()
    const num = parseInt(parts[1].trim(), 10)
    if (Number.isFinite(num) && num > 0) limit = Math.min(num, 30)
  }

  await m.react('⏳')
  await m.reply(box(line('᥉ᥱᥲꭇᥴһ𝗂ᥒ𝗀 𝖿᥆ꭇ : ' + query)))

  try {
    const queries = [query, query + ' sticker']
    const seen = new Set()
    let urls = []
    for (const q of queries) {
      try {
        const pins = await pinSearch(q)
        for (const p of pins) {
          const u = imageUrl(p)
          if (u && !seen.has(u)) { seen.add(u); urls.push(u) }
        }
      } catch (e) {}
      if (urls.length >= limit * 2) break
    }

    if (!urls.length) urls = await fallbackApi(query, limit)

    if (!urls.length) {
      await m.react('🪽')
      return m.reply(box(line('مفيـــش نتايـــج لـ : ' + query)))
    }

    for (let i = urls.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const t = urls[i]; urls[i] = urls[j]; urls[j] = t
    }

    const picks = urls.slice(0, limit)
    let sent = 0
    for (const u of picks) {
      try {
        const sticker = await toSticker(u)
        await conn.sendMessage(m.chat, { sticker }, { quoted: m })
        sent++
        await new Promise(r => setTimeout(r, 400))
      } catch (e) {
        console.error('[ملصقات] ' + e.message)
      }
    }

    if (!sent) {
      await m.react('🪽')
      return m.reply(box(line('مقدرتش أحوّل النتايـــج لملصقات')))
    }

    await m.react('🪽')
  } catch (e) {
    console.error(e)
    await m.react('🪽')
    await m.reply(box(line('حصل خطأ : ' + e.message)))
  }
}

handler.help = ['ملصقات <بحث> | <عدد>']
handler.tags = ['sticker','section5']
handler.command = /^(ملصقات|بين-ستيكر|pinsticker)$/i
export default handler
