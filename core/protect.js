// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/protect.js')).catch(() => {}) } catch {}
import * as J from './jid.js'

// حماية مالك البوت: لا يُطرد ولا يُنزَّل ولا يُحظر ولا يُنذَر ولا تُحذف رسائله ولا يُكتم، في أي مكان.
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
export const PROT_MSG = [SEP, '\u200f*⌗╏هــذا مــالك البــوت، لا يمكــن تنفيــذ ذلــك عليــه*', SEP].join('\n')

function ownerSet() {
  const s = new Set()
  const add = v => { const x = String(Array.isArray(v) ? v[0] : v || '').replace(/[^0-9]/g, ''); if (x) s.add(x) }
  ;[...(global.owner || []), ...(global.execOwners || []), ...(global.ownerLid || [])].forEach(add)
  return s
}
export function isOwnerJid(jid) {
  if (!jid || typeof jid !== 'string') return false
  const s = ownerSet()
  const c = [jid, J.toPn(jid), J.toLid(jid)].map(x => J.userOf(x))
  return c.some(u => u && s.has(u))
}
export function isProtected(conn, jid) {
  if (!jid) return false
  if (isOwnerJid(jid) || J.isMe(conn, jid)) return true
  // sub-bots (people who installed the bot with their own number) are NOT protected; only the owner and the main bot are
  return false
}
export default { isOwnerJid, isProtected, PROT_MSG }
