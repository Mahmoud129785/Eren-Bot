import * as J from '../core/jid.js'
// مضاد-سب: يحذف اي رسالة فيها شتيمة، ثلاث مخالفات = طرد. لا يطبق على المشرفين ولا المالك.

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

const AR = ['كسمك','كسمينك','كسختك','كس امك','كس اختك','كس','عرص','عرصه','متناك','متناكه','اتناك','قحب','قحبه','شرموط','شرموطه','خول','زب','زبي','منيوك','نيك امك','نيك','طيزك','لبوه','قواد','ديوث','زاني','ابن الوسخه','ابن المتناكه','ابن القحبه','ابن الكلب','ابن الحرام','يا حيوان','يلعن','يلعن ابوك','يلعن دينك','كلب','حمار','غبي','عاهره','وسخ','منيك','زانيه']
const EN = ['fuck','fucker','fucking','motherfucker','shit','bitch','asshole','dick','pussy','cunt','whore','slut','bastard']
const STRONG = new Set(['كلب','حمار','غبي','وسخ','يا حيوان'])   // كلمات خفيفة: لا تُحسب الا اذا مفردة
const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
const BAD = new Set([...AR, ...EN].map(norm))
const PHR = [...BAD].filter(w => w.includes(' '))
// --- كشف التحايل: رموز/نقاط/مسافات/ارقام داخل الكلمة، تكرار الحروف، واستبدال حروف لاتينية ---
const soft = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' }
const leet = s => s.replace(/(?<=[a-z])[01345@$!7]|[01345@$!7](?=[a-z])/g, c => LEET[c])
const rx = w => {
  const ch = [...w.replace(/\s+/g, '')].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const long = ch.length >= 4
  const sep = long ? '[^\\p{L}]{0,3}' : '[^\\p{L}\\s]{0,2}'
  const pre = /[ء-ي]/.test(w) ? '(?:ال|[وفبلكيتس])?' : ''
  return new RegExp('(?<![\\p{L}])' + pre + ch.map(c => c + '+').join(sep) + '(?![\\p{L}])', 'u')
}
const RX = [...BAD].filter(w => !STRONG.has(w) || true).map(w => ({ w, r: rx(w), light: STRONG.has(w) }))
export function hasBad(text) {
  const raw = soft(text)
  if (!raw.trim()) return false
  const cand = [raw, leet(raw)]
  for (const c of cand) {
    for (const { r, light, w } of RX) {
      if (light) continue
      if (r.test(c)) return true
    }
  }
  // كلمات خفيفة: كلمة مفردة فقط
  const toks = norm(text).split(' ')
  return RX.some(({ w, light }) => light && toks.includes(w))
}

let handler = toggleCmd('antiBad', 'مضــاد الســب', 'يحــذف أي رســالة فيهــا ســب او الفــاظ بذيئــة (لا يطبــق على المشــرفين)')
handler.raw = async function (m, { conn, chat, isOwner, isAdmin, isBotAdmin }) {
  if (!m.isGroup || m.fromMe || !chat?.antiBad || !isBotAdmin || isAdmin || isOwner) return
  const text = m.text || m.msg?.caption || ''
  if (!text || !hasBad(text)) return
  if (!m.sender || J.isMe(conn, m.sender)) return
  try { await conn.sendMessage(m.chat, { delete: { ...m.key, participant: m.key?.participant || m.sender } }) } catch { }
  chat.badWarns = chat.badWarns || {}; const w = chat.badWarns
  const key = J.userOf(J.toPn(m.sender))
  w[key] = (Number(w[key]) || 0) + 1
  const tag = '@' + key
  if (w[key] >= 3) {
    delete w[key]
    try {
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove')
      await conn.sendMessage(m.chat, { text: box(L('طــرد بســبب الســب'), KV('العضــو', tag), Q('بعــد 3 مخالفــات')), mentions: [m.sender] })
    } catch { }
  } else {
    await conn.sendMessage(m.chat, { text: box(L('تــم حــذف رســالة'), KV('العضــو', tag), KV('المخالفــات', `${w[key]}/3`), Q('ممنــوع الســب والألفــاظ البذيئــة')), mentions: [m.sender] }).catch(() => { })
  }
}
handler.help = ['مضاد-سب']
handler.tags = ['group']
handler.command = /^(مضاد-سب|مضاد_سب|مانع-الشتايم|مانع_الشتايم|antibad)$/i
handler.group = true
export default handler
