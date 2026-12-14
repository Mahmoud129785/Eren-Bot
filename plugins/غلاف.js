// ─── غلاف واتساب ───
// By Johan
// https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C

import { getBinaryNodeChild } from '@whiskeysockets/baileys'
import * as J from '../core/jid.js'

const FRAME = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const SIGN = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'

function frame(...lines) {
  return [FRAME, ...lines, '', SIGN, FRAME].join('\n')
}

// رقم مكتوب بإيد المستخدم (من غير أرقام المنشن)
function typedNumber(text) {
  const bare = String(text || '').replace(/@\d+/g, ' ').replace(/[^0-9]/g, '')
  return bare.length >= 6 ? bare : ''
}

// أي jid (منشن أو رد) يتحول لرقم، و@lid بيتحول بالمساعد بتاع البوت
async function toPhone(conn, jid) {
  const c = J.clean(jid)
  if (!c) return { jid: '', lid: false }
  const pn = await J.resolve(conn, c)
  if (!J.isLid(pn)) {
    const user = J.userOf(pn)
    if (/^\d{6,}$/.test(user)) return { jid: user + '@s.whatsapp.net', lid: false }
  }
  // منشن @lid مش قادرين نحوله لرقم: بنجرب نفس الـ lid، ولو فشل بنقول مفيش تحديد
  return { jid: J.isLid(c) ? c : '', lid: J.isLid(c) }
}

async function pickTarget(m, conn, text) {
  const typed = typedNumber(text)
  if (typed) return { jid: typed + '@s.whatsapp.net', lid: false, from: 'number' }

  const mentions = Array.isArray(m.mentionedJid) ? m.mentionedJid : []
  if (mentions.length) {
    const t = await toPhone(conn, mentions[0])
    return { ...t, from: 'mention', raw: mentions[0] }
  }

  const quoted = m.quoted ? (m.quoted.sender || m.quoted.participant) : ''
  if (quoted) {
    const t = await toPhone(conn, quoted)
    return { ...t, from: 'reply', raw: quoted }
  }

  const t = await toPhone(conn, m.sender)
  return { ...t, from: 'self', raw: m.sender }
}

function profileQuery(jid) {
  return {
    tag: 'iq',
    attrs: { to: 's.whatsapp.net', xmlns: 'w:biz', type: 'get' },
    content: [
      {
        tag: 'business_profile',
        attrs: { v: '244' },
        content: [{ tag: 'profile', attrs: { jid } }]
      }
    ]
  }
}

async function readCover(conn, jid) {
  const result = await conn.query(profileQuery(jid))
  const business = getBinaryNodeChild(result, 'business_profile')
  const profile = getBinaryNodeChild(business, 'profile')
  const cover = getBinaryNodeChild(profile, 'cover_photo')
  if (!cover || !cover.content) return null
  const url = cover.content.toString()
  if (!url) return null
  return { id: cover.attrs ? cover.attrs.id : '', url }
}

function coverCaption(cover) {
  return frame(
    '*صـــورة الغلـــاف*',
    `*⌗╏الايـــدي : ${cover.id}*`,
    '*دي صـــورة واتســـاب بزنـــس*',
    '*الصـــورة اتجابـــت بنجـــاح*'
  )
}

const NO_TARGET = frame('*⌗╏مقـــدرتش أحـــدد الشخـــص، منشنـــه أو رد علـــى رسالتـــه أو ابعـــت رقمـــه.*')
const noCover = (user) => frame(`*⌗╏الحســـاب ${user} مــا عنـــده صـــورة غــلاف (ᑲᥙ᥉𝗂ᥒᥱ᥉𐑈 ᥴ᥆᥎ᥱꭇ).*`)
const FAILED = frame('*حصلـــت مشكلـــة وإحنـــا بنجيـــب صـــورة الغلـــاف.*')

let handler = async (m, { conn, text }) => {
  try {
    const target = await pickTarget(m, conn, text)
    console.log('[غلاف]', target.from, 'raw=' + (target.raw || '-'), 'jid=' + (target.jid || '-'))
    if (!target.jid) return await conn.reply(m.chat, NO_TARGET, m)

    let cover = null
    try {
      cover = await readCover(conn, target.jid)
    } catch (e) {
      console.error('[غلاف] query', e)
    }
    if (!cover) return await conn.reply(m.chat, target.lid ? NO_TARGET : noCover(J.userOf(target.jid)), m)

    await conn.sendMessage(
      m.chat,
      { image: { url: cover.url }, caption: coverCaption(cover) },
      { quoted: m }
    )
  } catch (e) {
    console.error('[غلاف]', e)
    await m.reply(FAILED)
  }
}

handler.help = ['غلاف [رقم أو منشن أو رد]']
handler.tags = ['info']
handler.command = /^غلاف$/i

export default handler
