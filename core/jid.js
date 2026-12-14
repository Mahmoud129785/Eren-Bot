// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/jid.js')).catch(() => {}) } catch {}
// ═══════════════════════════════════════════════════════════
//  lib/jid.js — طبقة موحّدة للتعامل مع JID و LID والمنشن
//  - تحويل LID ↔ رقم الهاتف (مع حفظ الخريطة في قاعدة البيانات)
//  - التعلّم التلقائي من الرسائل والمجموعات والجهات
//  - تصحيح المنشن قبل الإرسال حسب نمط عنونة المجموعة (lid / pn)
// ═══════════════════════════════════════════════════════════

const PN = '@s.whatsapp.net'
const LID = '@lid'

const lidToPn = new Map()   // lidUser -> pnUser
const pnToLid = new Map()   // pnUser  -> lidUser
const knownLids = new Set() // كل LID شوهد حتى لو لم يُعرف رقمه
let dbRef = null
const refreshed = new Map() // آخر تحديث إجباري لبيانات كل مجموعة

// ───────────── أدوات نصية ─────────────
export const isStr = v => typeof v === 'string' && v.length > 0
export const userOf = jid => (isStr(jid) ? jid.split('@')[0].split(':')[0] : '')
export const isLid = jid => isStr(jid) && /@lid$/.test(jid)
export const isPn = jid => isStr(jid) && /@(s\.whatsapp\.net|c\.us)$/.test(jid)
export const isGroup = jid => isStr(jid) && /@g\.us$/.test(jid)

// إزالة رقم الجهاز (:12) وتوحيد c.us
export function clean(jid) {
  if (!isStr(jid)) return jid
  const t = jid.trim()
  const at = t.indexOf('@')
  if (at < 0) return t
  const user = t.slice(0, at).split(':')[0]
  let server = t.slice(at + 1)
  if (server === 'c.us') server = 's.whatsapp.net'
  return `${user}@${server}`
}

// ───────────── الحفظ في قاعدة البيانات ─────────────
export function bindDb(db) {
  if (!db || !db.data || dbRef === db.data) return
  dbRef = db.data
  if (!dbRef.lids || typeof dbRef.lids !== 'object') dbRef.lids = {}
  for (const [lid, pn] of Object.entries(dbRef.lids)) {
    if (/^\d+$/.test(lid) && /^\d+$/.test(String(pn))) {
      lidToPn.set(lid, String(pn)); pnToLid.set(String(pn), lid); knownLids.add(lid)
    }
  }
}

// ───────────── التعلّم ─────────────
export function learn(lid, pn) {
  const l = userOf(lid), p = userOf(pn)
  if (!l || !p || l === p || !/^\d+$/.test(p) || !/^\d+$/.test(l)) return false
  knownLids.add(l)
  if (lidToPn.get(l) === p) return false
  lidToPn.set(l, p); pnToLid.set(p, l)
  if (dbRef) { try { dbRef.lids[l] = p } catch { } }
  return true
}

// يتلقى زوجاً من المعرفات بأي ترتيب
export function learnPair(a, b) {
  if (!isStr(a) || !isStr(b)) return
  if (isLid(a)) knownLids.add(userOf(a))
  if (isLid(b)) knownLids.add(userOf(b))
  if (isLid(a) && isPn(b)) learn(a, b)
  else if (isPn(a) && isLid(b)) learn(b, a)
}

// عضو مجموعة: id / lid / jid / phoneNumber / pn بصيغ مختلفة حسب النسخة
export function learnParticipants(list) {
  if (!Array.isArray(list)) return
  for (const p of list) {
    if (!p || typeof p !== 'object') continue
    const all = [p.id, p.lid, p.jid, p.phoneNumber, p.pn, p.participant].filter(isStr).map(clean)
    const lid = all.find(isLid)
    const pn = all.find(isPn)
    if (lid) knownLids.add(userOf(lid))
    if (lid && pn) learn(lid, pn)
  }
}

export function learnKey(key = {}, extra = {}) {
  if (!key) return
  const k = key
  learnPair(k.participant, k.participantAlt)
  learnPair(k.participant, k.participantPn)
  learnPair(k.participant, k.senderPn)
  learnPair(k.remoteJid, k.remoteJidAlt)
  learnPair(k.remoteJid, k.senderPn)
  if (extra.participant) learnPair(k.participant, extra.participant)
}

// ───────────── التحويل المتزامن (من الذاكرة فقط) ─────────────
export function toPn(jid) {
  const c = clean(jid)
  if (!isLid(c)) return c
  const pn = lidToPn.get(userOf(c))
  return pn ? pn + PN : c
}

export function toLid(jid) {
  const c = clean(jid)
  if (!isPn(c)) return c
  const lid = pnToLid.get(userOf(c))
  return lid ? lid + LID : c
}

export function sameUser(a, b) {
  if (!isStr(a) || !isStr(b)) return false
  const x = toPn(a), y = toPn(b)
  if (userOf(x) === userOf(y) && userOf(x)) return true
  // قارن عبر الـ LID أيضاً
  const lx = isLid(clean(a)) ? userOf(a) : pnToLid.get(userOf(a))
  const ly = isLid(clean(b)) ? userOf(b) : pnToLid.get(userOf(b))
  return !!lx && !!ly && lx === ly
}

// هل المعرف رقم LID معروف؟ (يُستعمل في parseMention)
export function isKnownLidUser(user) {
  return knownLids.has(String(user)) || lidToPn.has(String(user))
}
export function isKnownPnUser(user) {
  return pnToLid.has(String(user))
}

// ───────────── التحويل غير المتزامن (يسأل المكتبة) ─────────────
export async function resolve(conn, jid) {
  const c = clean(jid)
  if (!isLid(c)) return c
  const hit = toPn(c)
  if (!isLid(hit)) return hit
  try {
    const repo = conn?.signalRepository?.lidMapping
    if (repo?.getPNForLID) {
      const pn = await repo.getPNForLID(c)
      if (pn) { learn(c, pn); const r = toPn(c); if (!isLid(r)) return r }
    }
  } catch { }
  return c
}

// ───────────── بيانات المجموعة ─────────────
const metaTtlStrict = true
export async function getGroupMeta(conn, chat, { force = false } = {}) {
  if (!isGroup(chat)) return null
  const cached = conn?.chats?.[chat]?.metadata
  // ⌗╏ cache expires after 5 min so admin changes made while the bot was offline are picked up
  const fresh = cached && cached.__at && Date.now() - cached.__at < 5 * 60 * 1000
  if (cached?.participants && !force && (fresh || !cached.__at && !metaTtlStrict)) { learnParticipants(cached.participants); return cached }
  try {
    const meta = await conn.groupMetadata(chat)
    if (meta) {
      try { Object.defineProperty(meta, '__at', { value: Date.now(), enumerable: false, writable: true }) } catch { }
      learnParticipants(meta.participants)
      if (conn.chats) {
        if (!conn.chats[chat]) conn.chats[chat] = { id: chat }
        conn.chats[chat].metadata = meta
      }
      return meta
    }
  } catch { }
  return cached || null
}

// هل المجموعة تستخدم LID في العضوية؟
export function addressingOf(meta) {
  if (!meta) return 'pn'
  if (meta.addressingMode === 'lid') return 'lid'
  if (meta.addressingMode === 'pn') return 'pn'
  const first = (meta.participants || [])[0]
  return isLid(first?.id) ? 'lid' : 'pn'
}

// يجد عضواً بأي صيغة معرّف
export function findParticipant(meta, jid) {
  if (!meta?.participants || !isStr(jid)) return null
  const j = clean(jid)
  const u = userOf(j)
  const pnJ = toPn(j), lidJ = toLid(j)
  for (const p of meta.participants) {
    const ids = [p.id, p.lid, p.jid, p.phoneNumber, p.pn].filter(isStr).map(clean)
    if (ids.some(x => x === j || x === pnJ || x === lidJ || userOf(x) === u)) return p
  }
  return null
}

// المعرّف الذي يجب استعماله داخل هذه المجموعة (نفس صيغة العضوية)
export function groupForm(meta, jid) {
  const j = clean(jid)
  const p = findParticipant(meta, j)
  if (p && isStr(p.id)) return clean(p.id)
  return toPn(j)
}

// صيغة موحّدة لقائمة الأعضاء: id/jid = رقم الهاتف إن عُرف وإلا LID
export function normalizeParticipants(list) {
  if (!Array.isArray(list)) return []
  learnParticipants(list)
  return list.map(p => {
    const all = [p.id, p.lid, p.jid, p.phoneNumber, p.pn].filter(isStr).map(clean)
    const lid = all.find(isLid) || null
    let pn = all.find(isPn) || (lid ? (toPn(lid) !== lid ? toPn(lid) : null) : null)
    const main = pn || lid || all[0] || null
    return { ...p, id: main, jid: main, lid, pn, admin: p.admin || null, rawId: p.id }
  })
}

// ───────────── تصحيح المنشن ─────────────
const TEXT_FIELDS = ['text', 'caption', 'conversation', 'contentText', 'footerText', 'description', 'title']

function replaceInStrings(obj, pairs, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return
  for (const k of Object.keys(obj)) {
    const v = obj[k]
    if (typeof v === 'string') {
      if (!v.includes('@')) continue
      let out = v
      for (const [from, to] of pairs) {
        if (from !== to) out = out.split('@' + from).join('@' + to)
      }
      if (out !== v) obj[k] = out
    } else if (v && typeof v === 'object' && !Buffer.isBuffer(v) && !(v instanceof Uint8Array) && k !== 'contextInfo') {
      replaceInStrings(v, pairs, depth + 1)
    }
  }
}

// يحوّل قائمة منشن إلى صيغة المجموعة ويعيد أزواج استبدال النص
async function mapMentions(conn, chat, list) {
  const arr = [...new Set((Array.isArray(list) ? list : []).filter(isStr).map(clean))]
  const pairs = []
  let meta = null
  if (isGroup(chat)) meta = await getGroupMeta(conn, chat)
  const out = arr.map(j => {
    const target = meta ? groupForm(meta, j) : toPn(j)
    const from = userOf(j)
    const to = userOf(target)
    if (from && to && from !== to) pairs.push([from, to])
    // أضف أيضاً الصيغة الأخرى كمصدر محتمل داخل النص
    const alt = isLid(j) ? userOf(toPn(j)) : userOf(toLid(j))
    if (alt && to && alt !== to) pairs.push([alt, to])
    return target
  })
  return { mentions: [...new Set(out)], pairs }
}

// للاستخدام داخل sendMessage(jid, content)
export async function fixContent(conn, chat, content) {
  if (!content || typeof content !== 'object') return content
  const hasTop = Array.isArray(content.mentions) && content.mentions.length
  const ci = content.contextInfo
  const hasCi = ci && Array.isArray(ci.mentionedJid) && ci.mentionedJid.length
  if (!hasTop && !hasCi) return content
  const src = [...(hasTop ? content.mentions : []), ...(hasCi ? ci.mentionedJid : [])]
  const { mentions, pairs } = await mapMentions(conn, chat, src)
  const next = { ...content }
  if (hasTop) next.mentions = mentions
  if (hasCi) next.contextInfo = { ...ci, mentionedJid: mentions }
  const holder = {}
  for (const f of TEXT_FIELDS) if (typeof next[f] === 'string') holder[f] = next[f]
  if (pairs.length) {
    replaceInStrings(holder, pairs)
    Object.assign(next, holder)
  }
  return next
}

// للاستخدام داخل relayMessage(jid, message) — رسالة proto جاهزة
export async function fixMessage(conn, chat, message, depth = 0) {
  if (!message || typeof message !== 'object' || depth > 10) return
  for (const k of Object.keys(message)) {
    const v = message[k]
    if (!v || typeof v !== 'object' || Buffer.isBuffer(v) || v instanceof Uint8Array) continue
    if (k === 'contextInfo' && Array.isArray(v.mentionedJid) && v.mentionedJid.length) {
      const { mentions, pairs } = await mapMentions(conn, chat, v.mentionedJid)
      v.mentionedJid = mentions
      if (pairs.length) replaceInStrings(message, pairs)
    } else {
      await fixMessage(conn, chat, v, depth + 1)
    }
  }
}

// ───────────── تعرّف على الرسائل الواردة (قبل smsg) ─────────────
export async function resolveIncoming(conn, m) {
  if (!m || !m.key) return
  bindDb(global.db)
  learnKey(m.key)
  const msg = m.message || {}
  const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.documentWithCaptionMessage?.message || msg
  const type = Object.keys(inner).find(k => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage')
  const ctx = (type && inner[type]?.contextInfo) || {}

  const wanted = new Set()
  const add = j => { if (isLid(clean(j)) && isLid(toPn(j))) wanted.add(clean(j)) }
  add(m.key.participant)
  if (!isGroup(m.key.remoteJid)) add(m.key.remoteJid)
  add(ctx.participant)
  ;(ctx.mentionedJid || []).forEach(add)
  if (!wanted.size) return

  for (const j of wanted) await resolve(conn, j)
  // ما زال مجهولاً → حمّل بيانات المجموعة وتعلّم منها
  const still = [...wanted].filter(j => isLid(toPn(j)))
  if (still.length && isGroup(m.key.remoteJid)) {
    const chat = m.key.remoteJid
    const last = refreshed.get(chat) || 0
    if (Date.now() - last > 60 * 1000) {
      refreshed.set(chat, Date.now())
      await getGroupMeta(conn, chat, { force: true })
    }
  }
}

// حساب بيوزر فقط: معرّف LID بلا رقم هاتف معروف
export function isUsernameOnly(jid) {
  const c = clean(jid)
  return isLid(c) && isLid(toPn(c))
}

export function isMe(conn, jid) {
  return sameUser(conn?.user?.id, jid) || sameUser(conn?.user?.lid, jid)
}

export default {
  isMe, isUsernameOnly, clean, userOf, isLid, isPn, isGroup, toPn, toLid, sameUser, learn, learnPair, learnKey,
  learnParticipants, resolve, resolveIncoming, getGroupMeta, addressingOf, findParticipant,
  groupForm, normalizeParticipants, fixContent, fixMessage, bindDb, isKnownLidUser, isKnownPnUser,
}
