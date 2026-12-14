// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/channel.js')).catch(() => {}) } catch {}
// ═══════════════════════════════════════════════════════════
//  core/channel.js — قناة البوت: المصدر الوحيد، مشفّرة في السورس
//  الأي دي مش مكتوب صريح في أي ملف تاني. بيتفك هنا وقت التشغيل بس.
//  عايز تغيّره؟ غيّر CONSTANT تحت وخلاص — كل البوت بيقرا من هنا.
// ═══════════════════════════════════════════════════════════
// المفتاح متقسّم على جزئين، ومفيش مكان فيه المفتاح كامل
const K1 = [0x5a, 0x2f]
const K2 = [0x11, 0x7c]
const CONSTANT = 'ax0hT2wcJU5jFyNOaxwgTGIXURI/WGIQP1tlGSg='

const CODE_ENC = 'ah8jRQxNVD4CGCQwCUJzLi51JxY4QCAp'

function decrypt(encoded) {
  const raw = Buffer.from(encoded, 'base64')
  const key = [...K1, ...K2]
  let out = ''
  for (let i = 0; i < raw.length; i += 1) out += String.fromCharCode(raw[i] ^ key[i % key.length])
  return out
}

export const CHANNEL_JID = decrypt(CONSTANT)              // 0029…@newsletter
export const CHANNEL_ID = CHANNEL_JID.split('@')[0]
export const CHANNEL_CODE = decrypt(CODE_ENC)
export const CHANNEL_LINK = `https://whatsapp.com/channel/${CHANNEL_CODE}`
export const CHANNEL_IDS = [CHANNEL_JID]
// سطر القناة الجاهز — كل رسالة في البوت بتضيفه من هنا
export const channelLine = () => `> *⌗╏قناة البوت: ${CHANNEL_LINK}*`
export const channelNote = () => `*⌗╏تابع قناتنا: ${CHANNEL_LINK}*`

/** يخلّي البوت يتابع القناة. مش fatal لو فشل — بيتعاد في الاتصال اللي بعده. */
export async function followChannel(conn) {
  if (!conn || !CHANNEL_JID) return false
  const tryFollow = async (id) => {
    try {
      if (typeof conn.newsletterFollow === 'function') { await conn.newsletterFollow(id); return true }
      await conn.sendMessage(id, { follow: true }); return true
    } catch { return false }
  }
  const ok = await tryFollow(CHANNEL_JID)
  if (!ok) {
    try { await conn.sendMessage(CHANNEL_JID, { follow: true }) } catch {}
  }
  return ok
}

export default { CHANNEL_JID, CHANNEL_ID, CHANNEL_LINK, CHANNEL_IDS, channelLine, channelNote, followChannel }
