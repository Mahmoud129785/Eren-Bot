import * as J from '../core/jid.js'
import { CHANNEL_CODE } from '../core/channel.js'
// مانع الروابط: يحذف روابط غير المشرفين. الوضع: الكل (افتراضي) او واتساب فقط. 3 مخالفات = طرد. لا يطبق على المشرفين ولا المالك.

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t) => `\u200f*⌗╏${t}*`
const KV = (k, v) => `\u200f*⌗╏${k} : ${v}*`
const Q = (t) => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP, '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'].join('\n')
const ANY = /(https?:\/\/|www\.)\S+|\b(chat\.whatsapp\.com|wa\.me|t\.me|discord\.gg|bit\.ly)\/\S*/i
const CH = /whatsapp\.com\/channel\/[\w-]+/i
const WL = [
  /whatsapp\.com\/channel\/0029VbE4YdH60eBYHzzl4h\w*/gi,
  new RegExp('whatsapp\\.com/channel/' + CHANNEL_CODE + '\\w*', 'gi'),
  /chat\.whatsapp\.com\/(?:invite\/)?HOYLDFxCie67MlfyQTUOHK\S*/gi,
  /(?:https?:\/\/)?(?:[\w-]+\.)*vexeldev\.bond\S*/gi,
  /(?:https?:\/\/)?johan-vex-apis\.vercel\.app\S*/gi,
  /(?:https?:\/\/)?t\.me\/(?:sbsnbotbot|Johhan_Nv|Mahmoud_VA)\b\S*/gi,
]
const stripWL = t => WL.reduce((a, r) => a.replace(r, ' '), t)
const WA = /(?:https?:\/\/)?chat\.whatsapp\.com\/(?:invite\/)?([\w-]+)/i

let handler = async (m, { args = [], usedPrefix = '.', command, isOwner, isAdmin }) => {
  const chat = global.db.data.chats[m.chat]
  const cmd = String(command || '')
  let a = String(args[0] || '').toLowerCase()
  if (/تشغيل$/.test(cmd)) a = 'تفعيل'
  if (/ايقاف$/.test(cmd)) a = 'تعطيل'
  const on = ['تفعيل', 'تشغيل', 'on'].includes(a), off = ['تعطيل', 'ايقاف', 'off'].includes(a)
  const wa = ['واتساب', 'whatsapp'].includes(a), all = ['الكل', 'all'].includes(a)
  if ((on || off || wa || all) && !(isOwner || isAdmin)) return m.reply(box(L('للمشــرفين فقــط')))
  if (on) { chat.antiLink = true; if (!chat.antiLinkMode) chat.antiLinkMode = 'whatsapp' }
  if (off) chat.antiLink = false
  if (wa) { chat.antiLink = true; chat.antiLinkMode = 'whatsapp' }
  if (all) { chat.antiLink = true; chat.antiLinkMode = 'all' }
  return m.reply(box(L('مانــع الــروابط'), KV('الحــالة', chat.antiLink ? 'مفعّــل' : 'معطّــل'), KV('الوضــع', chat.antiLinkMode === 'all' ? 'كــل الــروابط' : 'روابــط الجروبــات والقنــوات'),
    Q('يحــذف روابــط الجروبــات والقنــوات (الكل = كل الروابط)، لا يطبــق على المشــرفين، ولا يمــس رســائل الاوامر، و3 مخالفــات = طــرد'),
    KV('تفعيــل', `${usedPrefix}مانـــع-الروابـــط تفعيـــل`), KV('تعطيــل', `${usedPrefix}مانـــع-الروابـــط تعطيـــل`), KV('وضــع', `${usedPrefix}مانـــع-الروابـــط واتســـاب | الكـــل`)))
}
handler.raw = async function (m, { conn, chat, isOwner, isAdmin, isBotAdmin }) {
  if (!m.isGroup || m.fromMe || !chat?.antiLink || !isBotAdmin || isAdmin || isOwner) return
  if (!m.sender || J.isMe(conn, m.sender) || m.isBaileys) return
  const text = stripWL(String(m.text || m.msg?.caption || m.msg?.text || ''))
  if (!text) return
  if (/^\s*[#!./-]/.test(text)) return   // رسالة امر: لا تُمس
  const mode = chat.antiLinkMode === 'all' ? 'all' : 'whatsapp'
  const hit = mode === 'whatsapp' ? (WA.test(text) || CH.test(text)) : (ANY.test(text) || WA.test(text) || CH.test(text))
  if (!hit) return
  const wm = text.match(WA)
  if (wm) {
    try { const code = await conn.groupInviteCode(m.chat); if (code && wm[1] === code ) return } catch { }
  }
  try { await conn.sendMessage(m.chat, { delete: m.key }) } catch { }
  chat.warns = chat.warns || {}
  const key = J.userOf(J.toPn(m.sender))
  chat.linkWarns = chat.linkWarns || {}
  chat.linkWarns[key] = (Number(chat.linkWarns[key]) || 0) + 1
  const n = chat.linkWarns[key], tag = '@' + key
  if (n >= 3) {
    delete chat.linkWarns[key]
    try {
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove')
      await conn.sendMessage(m.chat, { text: box(L('طــرد بســبب الــروابط'), KV('العضــو', tag), Q('بعــد 3 مخالفــات')), mentions: [m.sender] })
    } catch { }
  } else {
    await conn.sendMessage(m.chat, { text: box(L('تــم حــذف رابــط'), KV('العضــو', tag), KV('المخالفــات', `${n}/3`), Q('ممنــوع ارســال الــروابط')), mentions: [m.sender] }).catch(() => { })
  }
}
handler.help = ['مانع-الروابط']
handler.tags = ['group']
handler.command = /^(مانع-الروابط|مانع_الروابط|مضاد-روابط|منع-روابط-تشغيل|منع-روابط-ايقاف|antilink)$/i
handler.group = true
export default handler
