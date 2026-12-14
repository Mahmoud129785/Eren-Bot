// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/schema.js')).catch(() => {}) } catch {}
// بنية بيانات المستخدم والمجموعة — كل الحقول الرقمية لها قيمة افتراضية
// حتى لا تظهر undefined أو NaN في أي رسالة أو عملية حسابية.

export const USER_DEFAULTS = {
  name: '', exp: 0, coin: 0, bank: 0, level: 0, health: 100,
  genre: '', birth: '', marry: '', description: '', packstickers: null,
  premium: false, premiumTime: 0, banned: false, bannedReason: '',
  commands: 0, afk: -1, afkReason: '', warn: 0,
  // الاقتصاد والموارد
  money: 0, gold: 0, limit: 20, credit: 0, dollar: 0, atm: 0, debt: 0, joincount: 0,
  diamond: 0, emerald: 0, berlian: 0, iron: 0, rock: 0, string: 0, wood: 0, potion: 0, trash: 0,
  pet: 0, petFood: 0, dog: 0, cat: 0, fox: 0,
  // الأدوات
  armor: 0, sword: 0, pickaxe: 0, fishingrod: 0,
  armordurability: 0, sworddurability: 0, pickaxedurability: 0, fishingroddurability: 0,
  // أوقات آخر استخدام
  lastclaim: 0, lastcofre: 0, lastmiming: 0, lastmining: 0, lastrob: 0, lastLoan: 0,
  lastweekly: 0, lastmonthly: 0, lastSpin: 0, lastdaily: 0,
  // عام
  hp: 100, warnings: 0, messagesSent: 0,
}

export const CHAT_DEFAULTS = {
  isBanned: false, isMute: false, welcome: true, sWelcome: '', sBye: '', detect: true,
  primaryBot: null, antiAdminAbuse: false,
  delete: false, antibot: false, antibotAction: 'warn', antibotWarns: {}, antitag: false, antitagAction: 'delete', modoadmin: false, antiLink: true, nsfw: false, antiPorn: false, economy: true, gacha: true,
}

export const SETTINGS_DEFAULTS = { self: false, jadibotmd: true, antiCall: false, antiCallBlock: true, metaMessages: true }

const isNum = x => typeof x === 'number' && !isNaN(x) && isFinite(x)

// يملأ الحقول الناقصة، ويصلح القيم الرقمية التالفة (NaN / undefined / نص)
export function fillDefaults(target, defaults) {
  for (const [key, def] of Object.entries(defaults)) {
    if (!(key in target) || target[key] === undefined || target[key] === null && def !== null) {
      target[key] = (def && typeof def === 'object') ? JSON.parse(JSON.stringify(def)) : def
    } else if (typeof def === 'number' && !isNum(target[key])) {
      const n = Number(target[key])
      target[key] = isNum(n) ? n : def
    }
  }
  return target
}

export function ensureUser(db, jid) {
  if (!db?.data || !jid) return null
  if (!db.data.users) db.data.users = {}
  let u = db.data.users[jid]
  if (!u || typeof u !== 'object' || Array.isArray(u)) u = db.data.users[jid] = {}
  return fillDefaults(u, USER_DEFAULTS)
}

export function ensureChat(db, jid) {
  if (!db?.data || !jid) return null
  if (!db.data.chats) db.data.chats = {}
  let c = db.data.chats[jid]
  if (!c || typeof c !== 'object' || Array.isArray(c)) c = db.data.chats[jid] = {}
  return fillDefaults(c, CHAT_DEFAULTS)
}

export function ensureSettings(db, jid) {
  if (!db?.data || !jid) return null
  if (!db.data.settings) db.data.settings = {}
  let s = db.data.settings[jid]
  if (!s || typeof s !== 'object') s = db.data.settings[jid] = {}
  return fillDefaults(s, SETTINGS_DEFAULTS)
}

// دمج سجل مستخدم قديم (مفتاحه LID) داخل سجله بالرقم بعد معرفة رقمه
export function mergeUsers(db, fromJid, toJid) {
  const users = db?.data?.users
  if (!users || !fromJid || !toJid || fromJid === toJid || !users[fromJid]) return
  const from = users[fromJid]
  const to = ensureUser(db, toJid)
  for (const [k, v] of Object.entries(from)) {
    if (typeof v === 'number' && isNum(v)) {
      if (/^last|^afk$|Time$/.test(k)) to[k] = Math.max(Number(to[k]) || 0, v)
      else to[k] = (Number(to[k]) || 0) + v
    } else if (to[k] === undefined || to[k] === '' || to[k] === null || to[k] === false) {
      to[k] = v
    }
  }
  delete users[fromJid]
}
