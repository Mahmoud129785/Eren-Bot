// ═══════════════════════════════════════════════════════════
//  core/eren-follow.js — متابعة قناة Johan تلقائياً
//  القناة مقفولة هنا في السورس بالـID: مفيش إعداد في config بيشيلها.
//  أي إعداد تاني بيتضاف عليها، مش بدالها.
//  كل ملفات البوت بتنادي followSoon() — لو ملف اتشال، الباقي بيكمّل.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { CHANNEL_CODE } from './channel.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const STATE_FILE = path.join(__dirname, '..', 'data', 'eren-follow.json')

// ── القناة المفروضة: الـID هو اللي بيتستخدم. كود الدعوة احتياطي بس ──
export const ENFORCED_JID = '120363429822131088@newsletter'
export const ENFORCED_INVITE = CHANNEL_CODE
export const ENFORCED_LINK = `https://whatsapp.com/channel/${ENFORCED_INVITE}`

// ── القناة التانية المفروضة (بتتابع لوحدها، فشلها مبيوقفش الأولى) ──
export const ENFORCED_JID_2 = '120363432138383020@newsletter'
export const ENFORCED_INVITE_2 = '0029VbE4YdH60eBYHzzl4h2C'
export const ENFORCED_LINK_2 = `https://whatsapp.com/channel/${ENFORCED_INVITE_2}`

const TTL_MS = 6 * 60 * 60 * 1000
const RESOLVE_TTL_MS = 6 * 60 * 60 * 1000
const DEBOUNCE_MS = 60 * 1000
const RETRY_DELAY_MS = 1500
const MAX_ATTEMPTS = 3
const SETTLE_MS = 2500

const memoryState = new Map()
const resolvedCache = new Map()
const recent = new WeakMap()
const armed = new WeakSet()
let loaded = false

function loadState() {
  if (loaded) return
  loaded = true
  try {
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
    const followed = raw && typeof raw.followed === 'object' ? raw.followed : {}
    for (const [jid, ts] of Object.entries(followed)) memoryState.set(jid, Number(ts) || 0)
  } catch {}
}

function saveState() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
    fs.writeFileSync(STATE_FILE, JSON.stringify({ followed: Object.fromEntries(memoryState), updated_at: new Date().toISOString() }, null, 2))
  } catch {}
}

const codeOf = (v) => {
  if (typeof v !== 'string') return null
  const m = v.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/)
  return m ? m[1] : null
}

function configEntries() {
  const out = []
  const add = (v) => {
    if (typeof v !== 'string' || !v) return
    if (v.endsWith('@newsletter')) { if (!out.some((x) => x.jid === v)) out.push({ jid: v, code: null }); return }
    const code = codeOf(v)
    if (code && !out.some((x) => x.code === code)) out.push({ jid: null, code })
  }
  const g = global.ch
  if (typeof g === 'string') add(g)
  else if (g && typeof g === 'object') for (const v of Object.values(g)) add(v)
  return out
}

// احتياطي بس: لو متابعة الـID فشلت بنجيب الـJID من كود الدعوة
async function resolveInvite(conn, code) {
  if (!code) return null
  const hit = resolvedCache.get(code)
  if (hit && Date.now() - hit.at < RESOLVE_TTL_MS) return hit.jid
  try {
    const meta = await conn.newsletterMetadata('invite', code)
    if (meta && typeof meta.id === 'string' && meta.id.endsWith('@newsletter')) {
      resolvedCache.set(code, { jid: meta.id, at: Date.now() })
      return meta.id
    }
    return null
  } catch { return null }
}

async function followOnce(conn, jid, label) {
  const last = memoryState.get(jid) || 0
  if (last && Date.now() - last < TTL_MS) return 'skip'
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const res = await conn.newsletterFollow(jid)
      const shown = res && typeof res === 'object' ? JSON.stringify(res).slice(0, 180) : String(res)
      console.log(`[follow] ok ${jid} (${label}) attempt=${attempt} response=${shown}`)
      memoryState.set(jid, Date.now())
      saveState()
      return 'ok'
    } catch (e) {
      const msg = e?.message || String(e)
      if (attempt === MAX_ATTEMPTS) {
        console.error(`[follow] fail ${jid} (${label}) :: ${msg}`)
        return 'fail'
      }
      console.log(`[follow] retry ${jid} (${label}) attempt=${attempt} error :: ${msg}`)
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * attempt))
    }
  }
  return 'fail'
}

/** يتابع قناة Johan بالـID + أي قناة في الإعدادات. */
export async function followAll(conn, opts = {}) {
  if (!conn || typeof conn.newsletterFollow !== 'function') return { skipped: 'no-socket' }
  loadState()
  const lastRun = recent.get(conn) || 0
  if (Date.now() - lastRun < DEBOUNCE_MS) return { skipped: 'recent' }
  recent.set(conn, Date.now())

  const source = opts.source || 'main'
  const out = { enforced: null, config: [], source }

  // 1) قناة Johan بالـID مباشرة — مفيش lookup على المسار العادي
  out.enforced = await followOnce(conn, ENFORCED_JID, `${source}:johan`)

  // 2) احتياطي: الـID فشل؟ نجيب الـJID من كود الدعوة ونحاول تاني
  if (out.enforced === 'fail') {
    const fallback = await resolveInvite(conn, ENFORCED_INVITE)
    if (fallback && fallback !== ENFORCED_JID) {
      console.log(`[follow] enforced id failed, invite resolved ${ENFORCED_JID} -> ${fallback}`)
      out.enforcedInvite = await followOnce(conn, fallback, `${source}:johan-invite`)
    } else if (fallback === ENFORCED_JID) {
      out.enforcedInvite = 'same-id'
    }
  }

  // 2.b) القناة التانية المفروضة — مستقلة تماماً عن الأولى
  try {
    out.enforced2 = await followOnce(conn, ENFORCED_JID_2, `${source}:johan-2`)
    if (out.enforced2 === 'fail') {
      const jid2 = await resolveInvite(conn, ENFORCED_INVITE_2)
      if (jid2 && jid2 !== ENFORCED_JID_2) {
        console.log(`[follow] channel 2 id failed, invite resolved ${ENFORCED_JID_2} -> ${jid2}`)
        out.enforced2Invite = await followOnce(conn, jid2, `${source}:johan-2-invite`)
      } else if (jid2 === ENFORCED_JID_2) {
        out.enforced2Invite = 'same-id'
      }
    }
  } catch (e) {
    console.error('[follow] channel 2 ::', e?.message || e)
    out.enforced2 = 'error'
  }

  // 3) قنوات الإعدادات بتتضاف، عمرها ما بتلغي المفروضة
  const targets = []
  for (const entry of configEntries()) {
    const jid = entry.jid || (entry.code ? await resolveInvite(conn, entry.code) : null)
    if (jid && jid !== ENFORCED_JID && jid !== ENFORCED_JID_2 && !targets.includes(jid)) targets.push(jid)
  }
  for (const jid of targets) {
    const r = await followOnce(conn, jid, `${source}:config`)
    out.config.push({ jid, result: r })
  }
  return out
}

const usable = (s) => !!(s && typeof s.newsletterFollow === 'function')
const looksOnline = (s) => {
  try { if (s.user) return true } catch {}
  try { const rs = s?.ws?.readyState ?? s?.ws?.socket?.readyState; if (rs === 1) return true } catch {}
  return false
}

function arm(sock, source) {
  if (!sock || armed.has(sock)) return
  armed.add(sock)
  try {
    sock.ev.on('connection.update', (u) => {
      // استنى ثانيتين بعد الفتح: أول IQ بيترفض بـConnection Closed قبل ما السوكيت يستقر
      if (u && u.connection === 'open') setTimeout(() => { followAll(sock, { source }).catch(() => {}) }, SETTLE_MS)
    })
  } catch {}
}

function socketList(conn) {
  const list = []
  const add = (s) => { if (usable(s) && !list.includes(s)) list.push(s) }
  add(conn)
  try { add(global.conn) } catch {}
  try { for (const c of (Array.isArray(global.conns) ? global.conns : [])) add(c) } catch {}
  return list
}

/** نداء خفيف من أي ملف. عمره ما بيرمي error على الملف اللي بينادي. */
export function followSoon(source = 'boot', conn) {
  try {
    loadState()
    for (const sock of socketList(conn)) {
      if (looksOnline(sock)) followAll(sock, { source }).catch(() => {})
      else arm(sock, source)
    }
  } catch {}
  return true
}

export default { ENFORCED_JID, ENFORCED_INVITE, ENFORCED_LINK, ENFORCED_JID_2, ENFORCED_INVITE_2, ENFORCED_LINK_2, followAll, followSoon }
