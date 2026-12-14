import * as J from '../core/jid.js'

// ═══════════════════════════════════════════════════════════
//  مضاد المكالمات — يرفض أي مكالمة واردة ويحظر المتصل (اختيارياً)
//  التشغيل (للمطور):  .مضاد-المكالمات تفعيل | تعطيل | حظر | رفض | حالة
//  أو من قائمة الخيارات:  .افتح مضادالمكالمات
// ═══════════════════════════════════════════════════════════

// ───────────── الزخرفة الموحدة ─────────────
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const E = '🪽'
const L = (t, e = E) => `\u200f*⌗╏${t}*`
const KV = (k, v, e = E) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP].join('\n')

const handled = (global.__anticallHandled = global.__anticallHandled || new Map()) // callId -> ts
const notified = (global.__anticallNotified = global.__anticallNotified || new Map()) // caller -> ts

const cfg = (conn) => {
  const s = global.db?.data?.settings?.[conn.user.jid] || {}
  return { enabled: !!(s.antiCall ?? global.opts?.antiCall), block: s.antiCallBlock !== false, settings: s }
}

function isBotOwner(jid) {
  const nums = [...(global.owner || [])].map(v => String(Array.isArray(v) ? v[0] : v).replace(/[^0-9]/g, '')).filter(Boolean)
  const lids = [...(global.ownerLid || [])].map(v => J.userOf(String(v))).filter(Boolean)
  const u = J.userOf(J.toPn(jid))
  return nums.includes(u) || lids.includes(u)
}

let handler = async (m, { conn, args = [], usedPrefix = '.', command, isROwner }) => {
  const arg = String(args[0] || '').toLowerCase()
  const { settings } = cfg(conn)
  const on = ['تفعيل', 'on', 'enable'].includes(arg)
  const off = ['تعطيل', 'off', 'disable'].includes(arg)
  const block = ['حظر', 'block'].includes(arg)
  const reject = ['رفض', 'reject'].includes(arg)
  const status = !arg || ['حالة', 'status'].includes(arg)
  if (!(on || off || block || reject || status)) return m.reply(box(L('الأمر غلط', '🪽'), KV('مــثال', `${usedPrefix}${command} تفعيل`)))
  if (!status && !isROwner) return m.reply(box(L('الأمر ده للمطور بس', '🪽')))

  if (on) { settings.antiCall = true; global.opts.antiCall = true }
  if (off) { settings.antiCall = false; global.opts.antiCall = false }
  if (block) { settings.antiCall = true; global.opts.antiCall = true; settings.antiCallBlock = true }
  if (reject) { settings.antiCall = true; global.opts.antiCall = true; settings.antiCallBlock = false }

  const c = cfg(conn)
  return m.reply(box(
    L('ᥲᥒ𝗍𝗂 ᥴᥲᥣᥣ𐑈'),
    KV('الحــالة', c.enabled ? 'مفــعّل' : 'معــطّل'),
    KV('الإجــراء', c.block ? 'ꭇᥱȷᥱᥴ𝗍 ᥲᥒժ ᑲᥣ᥆ᥴƙ' : 'ꭇᥱȷᥱᥴ𝗍 ᥆ᥒᥣᥡ'),
    Q('𝗍һᥱ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ 𝗂𐑈 ᥱxᥱmρ𝗍'),
    KV('ضــبط', `${usedPrefix}${command} تفعيل | تعطيل | حظر | رفض`),
  ))
}

// حدث المكالمات (يربطه handler.callUpdate)
handler.onCall = async function (calls) {
  const conn = this
  const c = cfg(conn)
  if (!c.enabled || !Array.isArray(calls)) return
  const now = Date.now()
  for (const call of calls) {
    if (call?.status !== 'offer' || !call.id) continue
    if (handled.has(call.id)) continue
    handled.set(call.id, now)
    if (handled.size > 200) for (const [k, t] of handled) if (now - t > 120000) handled.delete(k)

    const raw = call.callerPn || call.from
    const caller = await J.resolve(conn, raw).catch(() => J.toPn(raw))
    if (J.isMe(conn, caller) || isBotOwner(caller)) continue

    try { await conn.rejectCall(call.id, call.from) } catch { }

    // تنبيه المتصل مرة كل دقيقة
    if (!notified.has(caller) || now - notified.get(caller) > 60000) {
      notified.set(caller, now)
      try {
        await conn.sendMessage(call.from, {
          text: box(L(call.isVideo ? '᥎𝗂ժᥱ᥆ ᥴᥲᥣᥣ𐑈 ᥲꭇᥱ 𝖿᥆ꭇᑲ𝗂ժժᥱᥒ' : 'ᥴᥲᥣᥣ𐑈 ᥲꭇᥱ 𝖿᥆ꭇᑲ𝗂ժժᥱᥒ'), Q(c.block ? '𝗍һᥱ ᥴᥲᥣᥣ ᥕᥲ𐑈 ꭇᥱȷᥱᥴ𝗍ᥱժ ᥲᥒժ ᥡ᥆ᥙꭇ ᥒᥙmᑲᥱꭇ ᥕᥲ𐑈 ᑲᥣ᥆ᥴƙᥱժ' : '𝗍һᥱ ᥴᥲᥣᥣ ᥕᥲ𐑈 ꭇᥱȷᥱᥴ𝗍ᥱժ')),
        })
      } catch { }
    }
    if (c.block) {
      try { await conn.updateBlockStatus(J.isLid(caller) ? call.from : caller, 'block') } catch { }
    }
  }
}

handler.help = ['مضاد-المكالمات']
handler.tags = ['owner','section10']
handler.owner = true
handler.command = /^(مضاد-المكالمات|مضاد_المكالمات|anticall)$/i

export default handler
