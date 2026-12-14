import * as J from '../core/jid.js'

// ═══════════════════════════════════════════════════════════
//  كتم / الغاء كتم
//  .كتم @منشن | رقم | رد على رسالة   → البوت يمسح كل رسالة يرسلها الشخص
//  .الغاء-كتم @منشن | رقم | رد        → يرفع الكتم
//  .كتم قائمة                          → المكتومين في الجروب
//  للمشرفين فقط، ويحتاج البوت إشراف ليستطيع المسح.
// ═══════════════════════════════════════════════════════════
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t) => `\u200f*⌗╏${t}*`
const KV = (k, v) => `\u200f*⌗╏${k} : ${v}*`
const Q = (t) => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP].join('\n')

const UNMUTE = new Set(['الغاء-كتم', 'الغاء_كتم', 'الغاء', 'unmute', 'الغاءكتم'])

function ids(jid) {
  const out = new Set()
  for (const j of [jid, J.toPn(jid), J.toLid(jid)]) { const u = J.userOf(j); if (u) out.add(u) }
  return [...out]
}
function isBotOwner(jid) {
  const nums = [...(global.owner || [])].map((v) => String(Array.isArray(v) ? v[0] : v).replace(/[^0-9]/g, '')).filter(Boolean)
  const lids = [...(global.ownerLid || [])].map((v) => J.userOf(String(v))).filter(Boolean)
  return ids(jid).some((u) => nums.includes(u) || lids.includes(u))
}
function target(m, args) {
  const men = m.mentionedJid?.[0]
  if (men) return men
  if (m.quoted?.sender) return m.quoted.sender
  const num = String((args || []).join(' ')).replace(/[^0-9]/g, '')
  if (num.length >= 7 && num.length <= 15) return num + '@s.whatsapp.net'
  return null
}

let handler = async (m, { conn, args = [], usedPrefix = '.', command, participants = [], groupMetadata = {}, isBotAdmin }) => {
  const chat = global.db.data.chats[m.chat]
  if (!Array.isArray(chat.mutedUsers)) chat.mutedUsers = []
  const cmd = String(command || '').toLowerCase()
  const un = UNMUTE.has(cmd)

  if (!un && ['قائمة', 'list'].includes(String(args[0] || '').toLowerCase())) {
    const list = chat.mutedUsers
    if (!list.length) return m.reply(box(L('لستة المكتومين'), Q('لا يــوجد مكــتومين')))
    return conn.sendMessage(m.chat, { text: box(L('لستة المكتومين'), ...list.map((e) => `\u200f*⌗╏@${e.id}*`)), mentions: list.map((e) => e.id + '@s.whatsapp.net') }, { quoted: m })
  }

  const t = target(m, args)
  if (!t) {
    return m.reply(box(
      L(un ? 'ᥙᥒmᥙ𝗍ᥱ' : 'mᥙ𝗍ᥱ'),
      KV('الاســتخدام', `${usedPrefix}${command} @منشـــن`),
      Q(`${usedPrefix}${command} 201012345678`),
      Q('أو رد على رسالة الشخص')
    ))
  }
  const tid = J.userOf(J.toPn(t)) || J.userOf(t)
  const tag = '@' + tid
  const mention = [J.toPn(t)]

  if (un) {
    const before = chat.mutedUsers.length
    const mine = new Set(ids(t))
    chat.mutedUsers = chat.mutedUsers.filter((e) => !e.ids.some((x) => mine.has(x)))
    const removed = before !== chat.mutedUsers.length
    return conn.sendMessage(m.chat, { text: box(L('ᥙᥒmᥙ𝗍ᥱ'), KV('الحــساب', tag), Q(removed ? 'تــم الغــاء الكــتم' : 'هــذا الشــخص غــير مكــتوم')), mentions: mention }, { quoted: m })
  }

  if (isBotOwner(t) || J.isMe(conn, t)) return m.reply(box(L('mᥙ𝗍ᥱ'), Q('لا يمكــن كــتم مالــك البــوت أو البــوت')))
  const p = participants.find((x) => J.sameUser(x.jid || x.id, t) || (x.lid && J.sameUser(x.lid, t)))
  const owner = groupMetadata?.owner || groupMetadata?.ownerPn
  if (p?.admin === 'superadmin' || (owner && J.sameUser(owner, t))) return m.reply(box(L('mᥙ𝗍ᥱ'), Q('لا يمكــن كــتم مالــك الجــروب')))
  if (!p) return m.reply(box(L('mᥙ𝗍ᥱ'), Q('هــذا الشــخص ليــس في الجــروب')))

  const mine = new Set(ids(t))
  if (chat.mutedUsers.some((e) => e.ids.some((x) => mine.has(x)))) {
    return conn.sendMessage(m.chat, { text: box(L('mᥙ𝗍ᥱ'), KV('الحــساب', tag), Q('مكــتوم مــن قبــل')), mentions: mention }, { quoted: m })
  }
  chat.mutedUsers.push({ id: tid, ids: [...mine], at: Date.now() })
  return conn.sendMessage(m.chat, {
    text: box(L('mᥙ𝗍ᥱ'), KV('الحــساب', tag), Q('كــل رســائله ســتُمســح'), ...(isBotAdmin ? [] : [Q(' البــوت ليــس مشــرف، ارفعــه ليــمسح')]), Q(`${usedPrefix}الغاء-كتم ${tag} لرفـــع الكتـــم`)),
    mentions: mention
  }, { quoted: m })
}

// خطاف خام: يمسح رسائل المكتومين قبل أي معالجة، ويفرّغ النص حتى لا تعمل أوامرهم
handler.raw = async function (m, { conn, chat, isBotAdmin }) {
  try {
    const list = chat?.mutedUsers
    if (!m.isGroup || !Array.isArray(list) || !list.length || m.fromMe || !m.message || m.messageStubType) return
    const sender = m.sender
    if (!sender || J.isMe(conn, sender)) return
    const mine = new Set([...ids(sender), ...ids(m.key?.participant || '')])
    if (!list.some((e) => e.ids.some((x) => mine.has(x)))) return
    m.text = ''
    if (isBotAdmin) await conn.sendMessage(m.chat, { delete: m.key }).catch(() => { })
  } catch (e) { console.error('[mute]', e?.message) }
}

handler.help = ['كتم', 'الغاء-كتم']
handler.tags = ['group']
handler.command = /^(كتم|mute|الغاء-كتم|الغاء_كتم|الغاءكتم|الغاء|unmute)$/i
handler.group = true
handler.admin = true

export default handler
