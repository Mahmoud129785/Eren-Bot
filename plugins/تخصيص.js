import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

// ═══════════════════════════════════════════════════
//  تخصيص — لوحة واحدة لكل المضادات (تفعيل/تعطيل بزر)
//  .تخصيص  → قائمة بالحالة، اضغط أي مضاد لقلب حالته
//  لمشرفي الجروب (لكل جروب)، وإعدادات البوت العامة للمالك فقط
// ═══════════════════════════════════════════════════
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = t => `\u200f*⌗╏${t}*`
const KV = (k, v) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP].join('\n')

const SOCIAL = ['antiTiktok', 'antiYoutube', 'antiTelegram', 'antiFacebook', 'antiInstagram', 'antiTwitter', 'antiDiscord', 'antiThreads', 'antiTwitch']
const bool = k => ({ get: c => !!c[k], set: (c, v) => { c[k] = v } })

// مضادات الجروب (لكل جروب): يملك التحكم مشرفو الجروب
const GROUP = [
  { key: 'link', name: 'مانع الروابط', get: c => !!c.antiLink, set: (c, v) => { c.antiLink = v; if (v && !c.antiLinkMode) c.antiLinkMode = 'whatsapp' } },
  { key: 'social', name: 'مانع روابط التواصل', get: c => SOCIAL.some(k => c[k]), set: (c, v) => { for (const k of SOCIAL) c[k] = v } },
  { key: 'spam', name: 'مضاد الاسبام', ...bool('antiSpamAr') },
  { key: 'bad', name: 'مضاد السب', ...bool('antiBad') },
  { key: 'bot', name: 'مضاد البوتات', ...bool('antibot') },
  { key: 'story', name: 'مضاد الستوري', ...bool('antiStory') },
  { key: 'tag', name: 'مضاد المنشن', ...bool('antitag') },
  { key: 'case', name: 'مضاد الحالات', ...bool('antiCase') },
  { key: 'status', name: 'مضاد حالة الواتساب', ...bool('antiStatus') },
  { key: 'delete', name: 'مضاد الحذف', ...bool('delete') },
  { key: 'porn', name: 'مضاد الإباحية', ...bool('antiPorn') },
  { key: 'admin', name: 'حماية الاشراف', creatorOnly: true, ...bool('antiAdminAbuse') },
]
// إعدادات عامة للبوت كله: للمالك فقط
const GLOBAL = [
  { key: 'g_call', name: 'مضاد المكالمات (عام)', get: (c, conn) => !!((global.db.data.settings[conn.user.jid] || {}).antiCall), set: (c, v, conn) => { const s = global.db.data.settings[conn.user.jid] || (global.db.data.settings[conn.user.jid] = {}); s.antiCall = v; if (global.opts) global.opts.antiCall = v } },
  { key: 'g_del', name: 'مضاد الحذف الشامل (عام)', get: () => !!(global.__antidelState && global.__antidelState.on), set: (c, v) => { if (typeof global.__antidelSet === 'function') global.__antidelSet(v) } },
]

async function sendPanel(conn, m, feats, chat, note) {
  const rows = feats.map(f => {
    const on = f.get(chat, conn)
    return {
      header: '', title: `⌗╏${on ? '◉' : '○'} ${f.name}`,
      description: on ? 'مفعّل، اضغط للتعطيل' : 'معطّل، اضغط للتفعيل',
      id: `.تخصيص تبديل ${f.key}`,
    }
  })
  const onCount = feats.filter(f => f.get(chat, conn)).length
  const body = box(
    L('ᥴᥙ᥉𝗍᥆m𝗂𝗓ᥱ - تخــصيص المضـــادات'),
    ...(note ? [Q(note)] : []),
    KV('المــفعّل', `${onCount} / ${feats.length}`),
    Q('اختـــر مضـــاد لتغييـــر حالتـــه'),
  )
  const message = {
    viewOnceMessage: { message: { interactiveMessage: {
      body: { text: body },
      header: { title: '⌗╏ᥴᥙ᥉𝗍᥆m𝗂𝗓ᥱ', hasMediaAttachment: false },
      contextInfo: { mentionedJid: [m.sender] },
      nativeFlowMessage: {
        buttons: [
          { name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'خصائــص مضــادة', sections: [{ title: '⌗╏ᥴ᥆ᥒ𝗍ꭇ᥆ᥣ - المضـــادات', rows }] }) },
          { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⋄┄〘 ꭇᥱ𝖿ꭇᥱ᥉һ - تحديـــث 〙┄⋄', id: '.تخصيص' }) },
        ],
      },
    } } },
  }
  const msg = generateWAMessageFromContent(m.chat, message, { userJid: conn.user.jid, quoted: m })
  await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
}

let handler = async (m, { conn, args = [], isOwner, isROwner, isAdmin, isRAdmin }) => {
  const owner = !!(isOwner || isROwner)
  const inGroup = !!m.isGroup
  if (inGroup && !(isAdmin || owner)) return m.reply(box(L('للمشــرفين فقــط')))
  if (!inGroup && !owner) return m.reply(box(L('هذا الأمر داخل الجروب للمشــرفين')))
  const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {})
  const feats = [...(inGroup ? GROUP : []), ...(owner ? GLOBAL : [])]
  let note = ''
  if (String(args[0] || '') === 'تبديل') {
    const f = feats.find(x => x.key === args[1])
    if (!f) return m.reply(box(L('خيــار غيــر موجــود')))
    if (f.creatorOnly && !(isRAdmin || owner)) {
      note = 'حماية الاشراف لمالك الجروب فقط'
    } else {
      const nv = !f.get(chat, conn)
      f.set(chat, nv, conn)
      note = `${f.name} : ${nv ? 'تم التفعيل' : 'تم التعطيل'}`
    }
  }
  try {
    await sendPanel(conn, m, feats, chat, note)
  } catch (e) {
    await m.reply(box(L('تخــصيص المضــادات'), ...(note ? [Q(note)] : []), ...feats.map(f => KV(f.name, f.get(chat, conn) ? 'مفعّل' : 'معطّل')), Q('.تخصيص تبديل <key>')))
  }
}

handler.help = ['تخصيص']
handler.tags = ['group']
handler.command = /^(تخصيص|تخصيص-المضادات|customize)$/i

export default handler
