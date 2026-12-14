import * as J from '../core/jid.js'
// مضاد-ستوري: يحذف اي منشن حالة/ستوري يرسله شخص في الجروب. لا يطبق على المشرفين ولا المالك.

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t) => `\u200f*⌗╏${t}*`
const KV = (k, v) => `\u200f*⌗╏${k} : ${v}*`
const Q = (t) => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP, '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'].join('\n')
function toggleCmd(flag, title, desc) {
  return async (m, { args = [], usedPrefix = '.', command, isOwner, isAdmin }) => {
    const chat = global.db.data.chats[m.chat]
    const a = String(args[0] || '').toLowerCase()
    const on = ['تفعيل', 'تشغيل', 'on', 'enable'].includes(a)
    const off = ['تعطيل', 'ايقاف', 'off', 'disable'].includes(a)
    if ((on || off) && !(isOwner || isAdmin)) return m.reply(box(L('للمشــرفين فقــط')))
    if (on) chat[flag] = true
    if (off) chat[flag] = false
    return m.reply(box(L(title), KV('الحــالة', chat[flag] ? 'مفعّــل' : 'معطّــل'), Q(desc), KV('تفعيــل', `${usedPrefix}${command} تفعيـــل`), KV('تعطيــل', `${usedPrefix}${command} تعطيـــل`)))
  }
}

export function isStatusMention(m) {
  const msg = m.message || {}
  if (m.mtype === 'groupStatusMentionMessage' || m.mtype === 'statusMentionMessage') return true
  if (msg.groupStatusMentionMessage || msg.statusMentionMessage) return true
  const inner = msg.groupStatusMentionMessage?.message || msg.statusMentionMessage?.message
  if (inner?.protocolMessage?.type === 25) return true
  if (msg.protocolMessage?.type === 25) return true
  return false
}
let handler = toggleCmd('antiStory', 'مضــاد الســتوري', 'يحــذف أي ســتوري/حــالة يُمنشــن بهــا الجــروب (لا يطبــق على المشــرفين)')
handler.raw = async function (m, { conn, chat, isOwner, isAdmin, isBotAdmin }) {
  if (!m.isGroup || m.fromMe || !chat?.antiStory || !isBotAdmin || isAdmin || isOwner) return
  if (!isStatusMention(m)) return
  const sender = m.sender
  if (!sender || J.isMe(conn, sender)) return
  try { await conn.sendMessage(m.chat, { delete: { ...m.key, participant: m.key?.participant || sender } }) } catch { }
  await conn.sendMessage(m.chat, { text: box(L('تــم حــذف ســتوري'), KV('العضــو', '@' + J.userOf(J.toPn(sender))), Q('ممنــوع نشــر الســتوري في الجــروب')), mentions: [sender] }).catch(() => { })
}
handler.help = ['مضاد-ستوري']
handler.tags = ['group']
handler.command = /^(مضاد-ستوري|مضاد_ستوري|مضاد-الستوري|antitag)$/i
handler.group = true
export default handler
