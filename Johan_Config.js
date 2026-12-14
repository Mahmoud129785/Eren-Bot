// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./core/eren-follow.js').then((m) => m.followSoon('Johan_Config.js')).catch(() => {}) } catch {}
// ═══════════════════════════════════════════════════════════
//  config.js — متغيّرات عامة تعتمد عليها الإضافات
//  (كانت مفقودة فتسبب ReferenceError في الإضافات)
//  يُستورد من index.js بعد settings.js
// ═══════════════════════════════════════════════════════════
const def = (k, v) => { if (global[k] === undefined) global[k] = v }

const BOT = global.botname || global.wm || 'BOT'
// أرقام LID للمطورين الذين حساباتهم بيوزر فقط (بدون رقم): ضع هنا معرّف LID بدون @lid
def('ownerLid', [])
def('gt', BOT)
def('yt', global.github || global.channel || 'https://whatsapp.com/')
def('accountsgb', global.channel || global.github || 'https://whatsapp.com/')
def('igfg', '')
def('bottime', '')
def('htki', '┆')
def('xpperexp', 1)
def('canal1', global.channel || '')
def('canal2', global.channel || '')
def('canal3', global.channel || '')
def('canal4', global.channel || '')
def('flaaa', ['https://files.catbox.moe/9iytzn.jpg'])

// رموز الموارد
const EMOJI = {
  diamond: '💎', emerald: '💚', berlian: '♦️', iron: '⛓️', rock: '🪨', batu: '🪨', string: '🧵', wood: '🪵', kayu: '🪵',
  potion: '🧪', trash: '🗑️', sampah: '🗑️', pet: '🐾', petFood: '🍖', gold: '🪙', money: '💵', limit: '💎', exp: '✨',
  common: '📦', uncoommon: '🛍️', mythic: '🎁', legendary: '🗃️', gardenboxs: '🌱', coal: '⚫', joincount: '🎟️', kyubi: '🦊',
}
const emoticon = (name) => EMOJI[name] || '📦'
def('rpg', { emoticon })
def('rpgshop', { emoticon })

// رسائل جاهزة للإضافات القديمة
def('mid', {
  mAdvertencia: 'تحذير ⚠️ ',
  mTiktok: 'روابط تيك توك ممنوعة هنا',
  mYoutube: 'روابط يوتيوب ممنوعة هنا',
  mTelegram: 'روابط تيليجرام ممنوعة هنا',
  mFacebook: 'روابط فيسبوك ممنوعة هنا',
  mInstagram: 'روابط انستجرام ممنوعة هنا',
  mX: 'روابط تويتر ممنوعة هنا',
  mDiscord: 'روابط ديسكورد ممنوعة هنا',
  mThreads: 'روابط ثريدز ممنوعة هنا',
  mTwitch: 'روابط تويتش ممنوعة هنا',
})

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (e, t) => `\u200f*⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP].join('\n')
const lenguage = {
  smsAutoStik: () => box(L('🎨', 'الفيديو أطــول من 8 ثــوان')),
  smsApagar: () => 'ايقاف',
  smsSoloOwnerJB: () => box(L('👑', 'هــذه الميــزة للمطــور فقــط')),
  smsAfkResultTime: (t) => String(t ?? ''),
  smsAutoLv7: () => 'مكافأة المستوى',
}
def('lenguajeGB', new Proxy(lenguage, {
  get: (t, k) => (k in t ? t[k] : () => ''),
}))

// بداية لعبة سولو
def('initSolo', (user) => {
  if (!user) return user
  if (!user.solo || typeof user.solo !== 'object') user.solo = {}
  const s = user.solo
  for (const [k, v] of Object.entries({ atk: 10, def: 5, hp: 100, exp: 0, gold: 0 })) {
    if (!Number.isFinite(s[k])) s[k] = v
  }
  if (!Array.isArray(user.inventory)) user.inventory = []
  if (!Array.isArray(user.skills)) user.skills = []
  if (!Number.isFinite(user.hp)) user.hp = 100
  return user
})
