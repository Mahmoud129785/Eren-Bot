// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
import { normalizePhone, PHONE_ERROR } from '../core/phone.js'
try { import('../core/eren-follow.js').then((m) => m.followSoon('telegram/embedded.js')).catch(() => {}) } catch {}
/**
 * 🤖 telegram.js — بوت تنصيب تيليجرام لبوت واتساب (ملف واحد)
 *
 * التركيب:
 *   1) ضع هذا الملف في مجلد البوت الرئيسي (بجانب index.js).
 *   2) في index.js أضف:  import('./telegram.js').then((m) => m.startTelegram()).catch(console.error)
 *   3) في settings.js أضف global.telegram = { token: '...', developers: ['ايدي'], ... } (انظر الأسفل).
 *   يحتاج: lib/webinstall.js (نواة التنصيب) و Node 18+ — بدون أي مكتبة جديدة.
 *
 * الاشتراك الإجباري: القناة @TanjiroBotSup مفروضة دائما — يجب أن يكون البوت مشرفا فيها ليتحقق من الاشتراك.
 *
 * الإضافات: اشتراك إجباري شامل (رسائل + أزرار) مع كاش · حماية من السبام · نظام دعوات (+1 حد بوتات لكل دعوة ناجحة حتى +5)
 *           · نسخة احتياطية يومية تلقائية للمطورين · تنبيه المالك عند انقطاع بوته أكثر من 10 دقائق.
 *
 * الصور: ارفعها إلى مجلد  telegram_images/  بجانب هذا الملف بأسماء الشاشات: welcome.jpg menu.jpg create.jpg wait.jpg code.jpg
 *   success.jpg fail.jpg bots.jpg botpanel.jpg account.jpg stats.jpg help.jpg subscribe.jpg maintenance.jpg limit.jpg banned.jpg
 *   warn.jpg dev.jpg users.jpg broadcast.jpg ban.jpg settings.jpg logs.jpg  (jpg/png/webp). الصورة الناقصة = تظهر الشاشة نصا فقط.
 *   (اختياري) رابط بدل ملف: global.telegram.images = { welcome: 'https://...' } أو في IMAGE_URLS. مجلد آخر: global.telegram.imagesDir
 *
 * global.telegram = {
 *   token: process.env.TELEGRAM_TOKEN, developers: ['6648725611'], devUsername: '@Z_EX_10',
 *   channel: '', siteUrl: '', forceSub: [], defaultLimit: 2, vipLimit: 10, maxBotsTotal: 200, allowRestart: true,
 *   images: { welcome: 'https://...' }
 * }
 */
import fs from 'fs'
import path from 'path'
import { EventEmitter } from 'events'
import { fileURLToPath } from 'url'
import { createRequire } from 'node:module'
const { default: chalk } = createRequire(new URL('../package.json', import.meta.url))('chalk')

/* ════════ config.js ════════ */
const CFG = (() => {
/** إعدادات بوت التنصيب — تُقرأ من global.telegram (settings.js) مع قيم افتراضية */

const __dirname = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const ROOT = __dirname
const DATA = path.join(__dirname, 'data', 'telegram')
/** مجلد الصور على السيرفر: ضع فيه welcome.jpg و menu.jpg ... (jpg/png/webp) */
const IMAGES_DIR = path.join(__dirname, 'assets', 'telegram')

/** القناة المفروضة دائما (لا يمكن إزالتها من لوحة المطور) */
const MAIN_CHANNEL = '@Johhan_Nv'

/** (اختياري) روابط صور https لأي شاشة؛ إن تُركت فارغة تُقرأ الصورة من مجلد telegram_images. */
const IMAGE_URLS = {
  welcome: '', menu: '', create: '', wait: '', code: '', success: '', fail: '', bots: '', botpanel: '', account: '', stats: '',
  help: '', subscribe: '', maintenance: '', limit: '', banned: '', warn: '', dev: '', users: '', broadcast: '', ban: '', settings: '', logs: '',
}

/** يحوّل @user أو t.me/user أو user إلى رابط https صالح للأزرار */
const toUrl = (v) => {
  v = String(v || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  if (/^(t\.me|telegram\.me)\//i.test(v)) return 'https://' + v
  if (/^@?[A-Za-z0-9_]{4,}$/.test(v)) return 'https://t.me/' + v.replace(/^@/, '')
  return 'https://' + v.replace(/^\/+/, '')
}

function cfg() {
  const u = global.telegram || {}
  return {
    enabled: u.enabled !== false,
    token: (u.token || process.env.TELEGRAM_TOKEN || '').trim(),
    apiBase: u.apiBase || process.env.TELEGRAM_API || 'https://api.telegram.org',
    developers: (u.developers || []).map(String),
    devUsername: u.devUsername || '',
    forceSub: [...new Set([MAIN_CHANNEL, ...(u.forceSub || [])])],   // القناة الأساسية + أي قنوات إضافية
    defaultLimit: u.defaultLimit ?? 2,   // بوتات لكل مستخدم عادي
    vipLimit: u.vipLimit ?? 10,          // بوتات لمستخدم VIP
    maxBotsTotal: u.maxBotsTotal ?? 200,
    allowRestart: u.allowRestart !== false,
    channel: toUrl(u.channel || global.channel || MAIN_CHANNEL),
    group: toUrl(u.group || global.group || ''),
    siteUrl: toUrl(u.siteUrl || global.web?.publicUrl || global.siteUrl || ''),
    brand: u.brand || 'ᥱꭇᥱᥒ ᑲ᥆𝗍',
    images: { ...IMAGE_URLS, ...(u.images || {}) },
    imagesDir: u.imagesDir ? path.resolve(u.imagesDir) : IMAGES_DIR,
  }
}
const isDev = (id) => cfg().developers.includes(String(id))

return { ROOT, DATA, IMAGES_DIR, IMAGE_URLS, MAIN_CHANNEL, cfg, isDev }
})()

/* ════════ lib/api.js ════════ */
const API = (() => {
/**
 * عميل Telegram Bot API خفيف (fetch المدمج، بدون أي مكتبة).
 * - يدعم رفع الملفات (multipart) وإعادة المحاولة عند 429.
 * - Long polling مع إعادة اتصال تلقائية.
 */

class TgError extends Error {
  constructor(method, body, status) {
    super(`${method}: ${body?.description || status}`)
    this.code = body?.error_code || status
    this.description = body?.description || ''
    this.retryAfter = body?.parameters?.retry_after
    this.method = method
  }
}


/* ════════ رسائل غنية (Rich) + رموز بدل الإيموجي ════════ */
const GLYPH2 = { '🏠': '◆', '🔙': '‹', '📢': '◈', '✅': '✓', '🚀': '➤', '📱': '▣', '👤': '◉', '🎁': '❖', '📊': '▤', '❓': '?', '🌐': '◎', '👑': '♛', '💬': '✉', '❌': '✕', '💎': '◇', '🛠': '⌬', '⛔': '✕', '🟢': '●', '🔴': '○', '⏸': 'Ⅱ', '🤖': '▦', '⚙': '⌬', '🔄': '↻', '🗑': '✕', '➕': '+', '⬅': '‹', '➡': '›', '⚠': '!', '✨': '✦', '💳': '◇', '📅': '▤', '📨': '✉', '📤': '↑', '🔔': '◈', '📦': '▣', '👇': '', '🆓': '◇', '⏳': '…', '🔗': '↗', '🎉': '✦', '📌': '◈', '🔒': '▣', '🔓': '▢', '📞': '✉', '🔐': '▣', '💰': '◇', '⭐': '✦', '🔥': '✦', '📝': '▤', '📋': '▤', '🔎': '◎', '👥': '◉', '🕐': '◷', '⏰': '◷' }
const glyphAll = (t) => String(t ?? '').replace(/\uFE0F/g, '').replace(/\p{Extended_Pictographic}/gu, (m) => (m in GLYPH2 ? GLYPH2[m] : '◆')).replace(/ {2,}/g, ' ')
const RICH_ON = true
function styleKb(markup) {
  if (!markup || !Array.isArray(markup.inline_keyboard)) return markup
  return { ...markup, inline_keyboard: markup.inline_keyboard.map((row) => row.map((b) => {
    if (!b || typeof b !== 'object') return b
    const nb = { ...b, text: glyphAll(b.text) }
    if (!nb.style) nb.style = /cancel|del|rm|remove|ban|stop|kick|close/i.test(String(nb.callback_data || '')) ? 'danger' : /^(ok|chk|inst|add|new|yes|conf|start)/i.test(String(nb.callback_data || '')) ? 'success' : 'primary'
    return nb
  })) }
}
const isArabic = (t) => { const a = (String(t).match(/[\u0600-\u06FF]/g) || []).length; const l = (String(t).match(/[A-Za-z]/g) || []).length; return a > 0 && a >= l }
const richBlock = (lines) => lines.map((l) => `<p>${l}</p>`).join('')
function richHtml(text) {
  text = glyphAll(text).replace(/▰/g, '█').replace(/▱/g, '░')
  const out = []
  let first = true
  const parts = text.split(/(<pre[\s\S]*?<\/pre>|<blockquote[\s\S]*?<\/blockquote>)/)
  for (const part of parts) {
    if (!part) continue
    if (/^<pre/.test(part)) { out.push(part); first = false; continue }
    if (/^<blockquote/.test(part)) {
      const inner = part.replace(/^<blockquote[^>]*>|<\/blockquote>$/g, '').split('\n').filter((x) => x.trim())
      out.push(`<blockquote>${richBlock(inner)}</blockquote>`); first = false; continue
    }
    let tbl = [], ul = [], ol = [], kv = []
    const flush = () => {
      if (tbl.length) { out.push(`<table border="1">${tbl.map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('')}</table>`); tbl = [] }
      if (kv.length) {
        if (kv.length >= 2) out.push(`<table border="1">${kv.map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('')}</table>`)
        else out.push(`<p>${kv[0][2]}</p>`)
        kv = []
      }
      if (ul.length) { out.push(`<ul>${ul.map((x) => `<li><p>${x}</p></li>`).join('')}</ul>`); ul = [] }
      if (ol.length) { out.push(`<ol>${ol.map((x) => `<li><p>${x}</p></li>`).join('')}</ol>`); ol = [] }
    }
    for (const raw of part.split('\n')) {
      const l = raw.trim()
      if (!l) { flush(); continue }
      let m
      if ((m = l.match(/^(.*?)\s┃\s(.*)$/)) && m[1] && !/^<b>/.test(l)) { if (ul.length || ol.length || kv.length) flush(); tbl.push([m[1], m[2].replace(/^<b>|<\/b>$/g, '')]); continue }
      if ((m = l.match(/^[•▪◦·-]\s+(.+)$/))) { if (tbl.length || ol.length || kv.length) flush(); ul.push(m[1]); continue }
      if ((m = l.match(/^\d+[.)]\s+(.+)$/))) { if (tbl.length || ul.length || kv.length) flush(); ol.push(m[1]); continue }
      if ((m = l.match(/^([^:<>]{1,40}):\s+(.{1,200})$/)) && !/^https?/i.test(l)) { if (tbl.length || ul.length || ol.length) flush(); kv.push([m[1], m[2].replace(/^<b>|<\/b>$/g, ''), l]); continue }
      flush()
      if (/^[█░]{4,}$/.test(l)) { out.push(`<p><code>${l}</code></p>`); continue }
      if (first && /^<b>[^<]*<\/b>$/.test(l)) { out.push(`<h2>${l.replace(/<\/?b>/g, '')}</h2>`); first = false; continue }
      first = false
      out.push(`<p>${l}</p>`)
    }
    flush()
  }
  return out.join('')
}
function richPlain(text) { return glyphAll(text).replace(/\s┃\s/g, ' ┃ ') }

const isFile = (v) => v && typeof v === 'object' && (v.file !== undefined)

class Tg {
  constructor(token, { base = 'https://api.telegram.org', log = console } = {}) {
    this.token = token; this.base = base.replace(/\/$/, ''); this.log = log
    this.running = false; this.offset = 0; this.ctl = null
  }

  async call(method, params = {}, opts = {}) {
    if (params && params.reply_markup && params.reply_markup.inline_keyboard) params = { ...params, reply_markup: styleKb(params.reply_markup) }
    if (RICH_ON && params && params.parse_mode === 'HTML' && params.chat_id !== undefined) {
      try {
        if (method === 'sendMessage' && typeof params.text === 'string') {
          return await this.call2('sendRichMessage', { chat_id: params.chat_id, rich_message: { html: richHtml(params.text), is_rtl: isArabic(params.text) || undefined }, reply_markup: params.reply_markup, reply_parameters: params.reply_parameters, disable_notification: params.disable_notification }, opts)
        }
        if (method === 'editMessageText' && typeof params.text === 'string') {
          return await this.call2('editMessageText', { chat_id: params.chat_id, message_id: params.message_id, rich_message: { html: richHtml(params.text), is_rtl: isArabic(params.text) || undefined }, reply_markup: params.reply_markup }, opts)
        }
        if (method === 'sendPhoto' && typeof params.photo === 'string' && typeof params.caption === 'string') {
          return await this.call2('sendRichMessage', { chat_id: params.chat_id, rich_message: { html: `<figure><img src="tg://photo?id=p1"/></figure>${richHtml(params.caption)}`, is_rtl: isArabic(params.caption) || undefined, media: [{ id: 'p1', media: { type: 'photo', media: params.photo } }] }, reply_markup: params.reply_markup, reply_parameters: params.reply_parameters }, opts)
        }
      } catch (e) {
        if (/not modified/i.test(e.description || '')) throw e
        this.log?.warn?.('[TG-RICH] fallback', method, e.description || e.message)
      }
      const q = { ...params }
      if (typeof q.text === 'string') q.text = richPlain(q.text)
      if (typeof q.caption === 'string') q.caption = richPlain(q.caption)
      params = q
    }
    if (method === 'answerCallbackQuery' && params && typeof params.text === 'string') params = { ...params, text: glyphAll(params.text) }
    return this.call2(method, params, opts)
  }

  async call2(method, params = {}, { timeout = 35_000, retry = true } = {}) {
    const url = `${this.base}/bot${this.token}/${method}`
    const hasFile = Object.values(params).some(isFile)
    let init
    if (hasFile) {
      const fd = new FormData()
      for (const [k, v] of Object.entries(params)) {
        if (v === undefined || v === null) continue
        if (isFile(v)) {
          const buf = Buffer.isBuffer(v.file) ? v.file : fs.readFileSync(v.file)
          fd.append(k, new Blob([buf]), v.name || path.basename(String(v.file)) || 'file')
        } else fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v))
      }
      init = { method: 'POST', body: fd }
    } else {
      init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params) }
    }
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeout)
    try {
      const r = await fetch(url, { ...init, signal: ac.signal })
      const body = await r.json().catch(() => null)
      if (!body?.ok) {
        const err = new TgError(method, body, r.status)
        if (retry && err.code === 429 && err.retryAfter && err.retryAfter <= 30) {
          await new Promise((res) => setTimeout(res, err.retryAfter * 1000 + 200))
          return this.call2(method, params, { timeout, retry: false })
        }
        throw err
      }
      return body.result
    } finally { clearTimeout(t) }
  }

  /** تشغيل الاستقبال: handler(update) لا ينتظر اكتماله (يحافظ على سرعة الاستقبال) */
  async start(handler, { allowed = ['message', 'callback_query', 'my_chat_member'], timeoutSec = 25 } = {}) {
    if (this.running) return
    this.running = true
    // حذف أي webhook قديم كي يعمل getUpdates
    await this.call('deleteWebhook', { drop_pending_updates: false }).catch(() => {})
    let backoff = 1000
    while (this.running) {
      try {
        this.ctl = new AbortController()
        const ups = await this.call('getUpdates', { offset: this.offset, timeout: timeoutSec, allowed_updates: allowed }, { timeout: (timeoutSec + 10) * 1000 })
        backoff = 1000
        for (const u of ups) {
          this.offset = u.update_id + 1
          Promise.resolve().then(() => handler(u)).catch((e) => this.log.error?.('[TG] handler error:', e?.stack || e))
        }
      } catch (e) {
        if (!this.running) break
        const wait = e.code === 409 ? 5000 : e.code === 401 ? 60_000 : backoff
        this.log.error?.(`[TG] polling error: ${e.message} — retry in ${wait / 1000}s`)
        await new Promise((r) => setTimeout(r, wait))
        backoff = Math.min(backoff * 2, 30_000)
      }
    }
  }
  stop() { this.running = false }
}

return { TgError, Tg }
})()

/* ════════ lib/db.js ════════ */
const DB = (() => {
/** قاعدة بيانات JSON بسيطة وآمنة (كتابة ذرّية + تأخير للكتابة) */
const { DATA } = CFG

const FILE = path.join(DATA, 'db.json')
const fresh = () => ({ users: {}, bots: {}, settings: {}, logs: [], fileIds: {}, stats: { installs: 0 } })
let db = fresh(), timer = null
const DEFAULT_SETTINGS = { maintenance: false, installs: true, forceSub: true, notifyDev: true, welcomeBack: true }

function load() {
  fs.mkdirSync(DATA, { recursive: true })
  try { db = { ...fresh(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) } } catch { db = fresh() }
  db.settings = { ...DEFAULT_SETTINGS, ...db.settings }
  return db
}
function save(now = false) {
  const write = () => {
    timer = null
    try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE) } catch (e) { console.error('[TG-DB]', e.message) }
  }
  if (now) { clearTimeout(timer); return write() }
  if (!timer) { timer = setTimeout(write, 400); timer.unref?.() }
}
process.on('exit', () => { if (timer) { clearTimeout(timer); try { fs.writeFileSync(FILE, JSON.stringify(db)) } catch {} } })

const get = () => db
const file = FILE

function ensureUser(from) {
  const id = String(from.id)
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'ᥙ᥉ᥱꭇ'
  let u = db.users[id]
  if (!u) { u = db.users[id] = { id, joined: Date.now(), banned: false, vip: false, limit: null, blocked: false }; log('user', `ᥒᥱᥕ ᥙ᥉ᥱꭇ ${name} (${id})`) }
  u.name = name; u.username = from.username || ''; u.last = Date.now(); u.blocked = false
  save(); return u
}
const user = (id) => db.users[String(id)]
const userBots = (id) => Object.values(db.bots).filter((b) => b.owner === String(id))
const botByNumber = (n) => db.bots[n]
function log(type, text) {
  db.logs.push({ t: Date.now(), type, text }); if (db.logs.length > 300) db.logs.splice(0, db.logs.length - 300); save()
}
const setting = (k) => db.settings[k]
function toggle(k) { db.settings[k] = !db.settings[k]; save(); return db.settings[k] }

return { DEFAULT_SETTINGS, load, save, get, file, ensureUser, user, userBots, botByNumber, log, setting, toggle }
})()

/* ════════ lib/app.js ════════ */
const APP = (() => {
/** حالة مشتركة بين الملفات */
const app = {
  tg: null, me: null, wa: null,
  states: new Map(),     // uid -> حالة محادثة (انتظار رقم/نص...)
  pending: new Map(),    // number -> { uid, chatId, msg } تنصيبات جارية
  bcRunning: false,
  startedAt: Date.now(),
}
const TTL = 10 * 60_000
function setState(uid, st) { app.states.set(String(uid), { ...st, exp: Date.now() + TTL }) }
function getState(uid) {
  const s = app.states.get(String(uid))
  if (s && s.exp < Date.now()) { app.states.delete(String(uid)); return null }
  return s || null
}
const clearState = (uid) => app.states.delete(String(uid))

return { app, setState, getState, clearState }
})()

/* ════════ lib/wa.js ════════ */
const WA_LOCAL = (() => {
/**
 * طبقة الربط مع نظام التنصيب الموجود في البوت (freddyJadiBot في plugins/sockets-serbot.js)
 * — نفس الآلية التي يستخدمها موقع التنصيب (web.js)، فلا يوجد ازدواج ولا تعارض.
 */
const { ROOT } = CFG

const installEvents = new EventEmitter()
installEvents.setMaxListeners(50)
const emit = (ev, data) => { try { installEvents.emit(ev, data) } catch (e) { console.error('[TG-WA] listener:', e.message) } }

const SESS = path.join(ROOT, 'jadibts')
const STOP_FILE = path.join(SESS, '.stopped.json')
const CODE_WAIT_MS = 60_000      // انتظار توليد الكود
const CODE_TTL_MS = 120_000      // صلاحية الكود قبل الإلغاء
const jobs = new Map()           // number -> { state, code, error, name, opts, timer, linkedOnce }

/* ───── البوتات الموقوفة يدويا (تُحفظ على القرص) ───── */
global.stoppedBots = global.stoppedBots instanceof Set ? global.stoppedBots : new Set()
try { for (const n of JSON.parse(fs.readFileSync(STOP_FILE, 'utf8'))) global.stoppedBots.add(String(n)) } catch {}
const saveStopped = () => { try { fs.mkdirSync(SESS, { recursive: true }); fs.writeFileSync(STOP_FILE, JSON.stringify([...global.stoppedBots])) } catch {} }

const dirOf = (n) => path.join(SESS, n)
const base = (id) => String(id || '').split(':')[0].split('@')[0]
const socksOf = (n) => (global.conns || []).filter((c) => c?.user && base(c.user.id) === n)
const registered = (n) => { try { return !!JSON.parse(fs.readFileSync(path.join(dirOf(n), 'creds.json'), 'utf8')).registered } catch { return false } }
const progress = (j) => j && ['starting', 'code'].includes(j.state)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const err = (msg, status) => Object.assign(new Error(msg), { status })

const isOnline = (n) => socksOf(n).length > 0
const isStopped = (n) => global.stoppedBots.has(n)
const getJob = (n) => jobs.get(n)

function listBots() {
  const out = []
  try {
    for (const f of fs.readdirSync(SESS)) {
      if (!/^\d+$/.test(f) || !fs.statSync(path.join(SESS, f)).isDirectory()) continue
      out.push({ number: f, online: isOnline(f), hasCreds: fs.existsSync(path.join(SESS, f, 'creds.json')) })
    }
  } catch {}
  return out
}

function closeSocks(n) {
  for (const s of socksOf(n)) {
    try { s.ev.removeAllListeners() } catch {}
    try { s.ws.close() } catch {}
    const i = global.conns.indexOf(s); if (i >= 0) global.conns.splice(i, 1)
  }
}
function killPending(job) {
  clearTimeout(job.timer)
  if (job.opts) { job.opts.cancelled = true; const s = job.opts.getSock?.(); try { s?.ev?.removeAllListeners() } catch {} try { s?.ws?.close() } catch {} }
}
function wipeIfUnregistered(n) { if (!registered(n)) try { fs.rmSync(dirOf(n), { recursive: true, force: true }) } catch {} }

function fail(job, msg) {
  const was = job.state
  killPending(job); closeSocks(job.number)
  job.state = 'failed'; job.error = msg
  wipeIfUnregistered(job.number)
  if (was !== 'failed' && was !== 'linked') emit('failed', { number: job.number, error: msg })
}

/** يبدأ التنصيب ويرجع job فيه code (بعد ظهوره) أو الخطأ */
async function startInstall(number, who = '') {
  const old = jobs.get(number)
  if (progress(old)) { if (old.state === 'code') return old; throw err('ᥲᥒ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ ꭇᥙᥒᥒ𝗂ᥒ𝗀 𝖿᥆ꭇ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ, ᥕᥲ𝗂𝗍 ᥲ m᥆mᥱᥒ𝗍.', 409) }
  if (isOnline(number)) throw err('𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥲᥒժ ᥆ᥒᥣ𝗂ᥒᥱ.', 409)
  if (base(global.conn?.user?.id) === number) throw err('𝗍һ𝗂𐑈 𝗂𐑈 𝗍һᥱ mᥲ𝗂ᥒ ᑲ᥆𝗍 ᥒᥙmᑲᥱꭇ.', 409)
  if (!global.conn?.user) throw err('𝗍һᥱ mᥲ𝗂ᥒ ᑲ᥆𝗍 𝗂𐑈 ᥒ᥆𝗍 ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ ꭇ𝗂𝗀һ𝗍 ᥒ᥆ᥕ, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ ᥉һ᥆ꭇ𝗍ᥣᥡ.', 503)

  const dir = dirOf(number)
  if (fs.existsSync(dir) && !registered(number)) fs.rmSync(dir, { recursive: true, force: true })   // جلسة قديمة غير مكتملة
  fs.mkdirSync(dir, { recursive: true })
  global.stoppedBots.delete(number); saveStopped()

  const job = { number, state: 'starting', code: null, error: null, name: '', who }
  jobs.set(number, job)
  const opts = {
    pathfreddyJadiBot: dir, m: null, conn: global.conn, args: [], usedPrefix: '/', command: 'تنصيب', fromCommand: false, phone: number,
    onCode: (e, code) => {
      if (job.state !== 'starting') return
      if (e || !code) return fail(job, 'ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 ᥴꭇᥱᥲ𝗍ᥱ 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ, ᥴһᥱᥴƙ 𝗍һᥱ ᥒᥙmᑲᥱꭇ ᥲᥒժ 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.')
      job.code = code; job.state = 'code'
      job.timer = setTimeout(() => { if (job.state === 'code') fail(job, '𝗍һᥱ ᥴ᥆ժᥱ ᥱxρ𝗂ꭇᥱժ. ꭇᥱ𝗊ᥙᥱ᥉𝗍 ᥲ ᥒᥱᥕ ᥴ᥆ժᥱ.') }, CODE_TTL_MS)
    },
    onOpen: (sock) => {
      clearTimeout(job.timer)
      job.name = sock?.authState?.creds?.me?.name || sock?.user?.name || ''
      emit('online', { number, name: job.name })
      if (job.state === 'code' || job.state === 'starting') { job.state = 'linked'; emit('linked', { number, name: job.name }) }
    },
    onLoggedOut: () => {
      if (progress(job)) return fail(job, 'ᥕһᥲ𝗍᥉ᥲρρ ꭇᥱȷᥱᥴ𝗍ᥱժ 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.')   // فشل أثناء الربط
      job.state = 'failed'; job.error = 'ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍 𝖿ꭇ᥆m 𝗍һᥱ ժᥱ᥎𝗂ᥴᥱ.'; emit('loggedout', { number })
    },
  }
  job.opts = opts
  const { freddyJadiBot } = await import('../plugins/sockets-serbot.js')
  freddyJadiBot(opts, number).catch((e) => fail(job, '𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥱꭇꭇ᥆ꭇ: ' + (e?.message || e)))

  const t0 = Date.now()
  while (job.state === 'starting' && Date.now() - t0 < CODE_WAIT_MS) await sleep(250)
  if (job.state === 'starting') fail(job, '𝗍һᥱ ᥴ᥆ժᥱ ꭇᥱ𝗊ᥙᥱ᥉𝗍 𝗍𝗂mᥱժ ᥆ᥙ𝗍, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.')
  return job
}

/** إلغاء عملية تنصيب لم تكتمل */
function cancelInstall(number) {
  const j = jobs.get(number)
  if (!progress(j)) return false
  killPending(j); closeSocks(number); j.state = 'failed'
  wipeIfUnregistered(number); jobs.delete(number)
  return true
}

/** إيقاف بوت (يبقى مثبتا ولا يعمل ولا يُعاد تشغيله تلقائيا) */
async function stopBot(number) {
  global.stoppedBots.add(number); saveStopped()
  const j = jobs.get(number); if (j?.opts) killPending(j)
  closeSocks(number)
  return true
}

/** تشغيل بوت مثبت من جلسته المحفوظة */
function reviveBot(number) {
  global.stoppedBots.delete(number); saveStopped()
  if (isOnline(number)) return 'already'
  const old = jobs.get(number); if (progress(old)) return 'busy'
  if (!registered(number)) return 'nocreds'
  const job = { number, state: 'starting', code: null, error: null, name: '', linkedOnce: true }
  jobs.set(number, job)
  const opts = {
    pathfreddyJadiBot: dirOf(number), m: null, conn: global.conn, args: [], usedPrefix: '/', command: 'jadibot', fromCommand: false,
    onOpen: (sock) => { job.state = 'linked'; job.name = sock?.authState?.creds?.me?.name || ''; emit('online', { number, name: job.name }) },
    onLoggedOut: () => { job.state = 'failed'; emit('loggedout', { number }) },
  }
  job.opts = opts
  import('../plugins/sockets-serbot.js').then((m) => m.freddyJadiBot(opts, number)).catch((e) => { job.state = 'failed'; console.error('[TG-WA] revive:', e?.message || e) })
  return 'started'
}

/** حذف بوت نهائيا (تسجيل خروج + حذف الجلسة) */
async function removeBot(number) {
  const j = jobs.get(number); if (j?.opts) killPending(j)
  const s = socksOf(number)[0]
  if (s) { try { await Promise.race([s.logout?.(), sleep(5000)]) } catch {} }
  closeSocks(number); jobs.delete(number)
  if (global.stoppedBots.delete(number)) saveStopped()
  try { fs.rmSync(dirOf(number), { recursive: true, force: true }) } catch {}
}

return { installEvents, isOnline, isStopped, getJob, listBots, startInstall, cancelInstall, stopBot, reviveBot, removeBot }
})()


/* ════════ lib/cluster.js — عدة سيرفرات: لما يمتلئ سيرفر ينتقل التنصيب للي بعده ════════ */
import crypto from 'crypto'
import http from 'http'
const CL = (() => {
const FILE_W = path.join(CFG.DATA, 'workers.json'), FILE_O = path.join(CFG.DATA, 'owners.json')
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }
const wr = (f, o) => { try { fs.mkdirSync(CFG.DATA, { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1)); fs.renameSync(f + '.tmp', f) } catch (e) { console.error('[CLUSTER]', e.message) } }
/** workers.json: [{ id, name, url, secret, capacity, enabled }] — الأول 'local' = هذا السيرفر */
let workers = rd(FILE_W, null)
if (!Array.isArray(workers) || !workers.length) { workers = [{ id: 'local', name: 'main', capacity: CFG.maxBotsTotal || 200, enabled: true }]; wr(FILE_W, workers) }
const owners = rd(FILE_O, {})
const st = new Map()            // id -> { ok, count, bots, at, seq }
const mirror = new Map()        // number -> job (للسيرفرات البعيدة)
const reloadWorkers = () => { const w = rd(FILE_W, null); if (Array.isArray(w) && w.length) workers = w }
const sign = (secret, ts, p, body) => crypto.createHmac('sha256', secret).update(`${ts}\n${p}\n${body}`).digest('hex')

const pq = new Map(), pend = new Map()
const pullCall = (w, method, p, bodyObj, ms) => new Promise((resolve, reject) => {
  const cid = crypto.randomBytes(8).toString('hex'); const q = pq.get(w.id) || { cmds: [], wake: null }; pq.set(w.id, q)
  const timer = setTimeout(() => { pend.delete(cid); q.cmds = q.cmds.filter((c) => c.cid !== cid); reject(Object.assign(new Error('worker timeout'), { status: 504 })) }, ms)
  pend.set(cid, { resolve, reject, timer, wid: w.id })
  q.cmds.push({ cid, method, p, body: bodyObj || null }); if (q.wake) { const f = q.wake; q.wake = null; f() }
})
const pullAuth = (id, ts, p, body, sig) => {
  const w = W(String(id)); if (!w || w.mode !== 'pull' || w.enabled === false || !w.secret) return null
  const good = sign(w.secret, ts, p, body)
  if (!ts || Math.abs(Date.now() - Number(ts)) > 60_000 || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  return w
}
const pullPoll = (w) => new Promise((resolve) => {
  const q = pq.get(w.id) || { cmds: [], wake: null }; pq.set(w.id, q)
  const take = () => resolve(q.cmds.splice(0, 10))
  if (q.cmds.length) return take()
  const t = setTimeout(() => { q.wake = null; resolve([]) }, 25_000)
  q.wake = () => { clearTimeout(t); take() }
})
const pullResult = (w, cid, status, json) => {
  const p = pend.get(cid); if (!p || p.wid !== w.id) return false
  clearTimeout(p.timer); pend.delete(cid)
  if (status >= 400) p.reject(Object.assign(new Error((json && json.error) || `HTTP ${status}`), { status })); else p.resolve(json || {})
  return true
}
async function rcall(w, method, p, bodyObj, ms = 70_000) {
  if (w.mode === 'pull') return pullCall(w, method, p, bodyObj, ms)
  const body = bodyObj ? JSON.stringify(bodyObj) : ''
  const ts = String(Date.now())
  const r = await fetch(w.url.replace(/\/$/, '') + p, {
    method, body: body || undefined, signal: AbortSignal.timeout(ms),
    headers: { 'content-type': 'application/json', 'x-vex-ts': ts, 'x-vex-sig': sign(w.secret, ts, p, body) },
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status })
  return j
}
const remote = () => workers.filter((w) => w.id !== 'local' && w.enabled !== false)
const W = (id) => workers.find((w) => w.id === id)
const countOf = (w) => (w.id === 'local' ? WA_LOCAL.listBots().length : st.get(w.id)?.count ?? 0)
const roomOf = (w) => w.enabled !== false && (w.id === 'local' || st.get(w.id)?.ok) && countOf(w) + [...mirror.values()].filter((j) => j.worker === w.id && j.state !== 'linked' && j.state !== 'failed').length < (w.capacity || 0)
const pick = () => workers.find(roomOf)
const hasRoom = () => !!pick()
const ownerOf = (n) => owners[n] && W(owners[n]) ? owners[n] : 'local'

async function poll() {
  reloadWorkers()
  await Promise.all(remote().map(async (w) => {
    const s = st.get(w.id) || { ok: false, count: 0, bots: new Map(), seq: 0 }
    try {
      const j = await rcall(w, 'GET', `/health?since=${s.seq}`, null, 8000)
      s.ok = true; s.count = j.count; s.at = Date.now(); s.bots = new Map((j.bots || []).map((b) => [b.number, b]))
      for (const e of j.events || []) { s.seq = Math.max(s.seq, e.seq); if (e.ev === 'loggedout') WA_LOCAL.installEvents.emit('loggedout', e.data) }
      s.seq = Math.max(s.seq, j.seq || 0)
      for (const b of j.bots || []) owners[b.number] = w.id
    } catch (e) { if (s.ok) console.error('[CLUSTER] worker down:', w.id, e.message); s.ok = false }
    st.set(w.id, s)
  }))
  wr(FILE_O, owners)
}
let timer = null
const start = () => { if (timer) return; poll(); timer = setInterval(poll, 15_000); timer.unref?.() }

function track(w, number, job) {
  const t0 = Date.now()
  const tick = async () => {
    if (mirror.get(number) !== job || job.state === 'linked' || job.state === 'failed') return
    try {
      const r = await rcall(w, 'GET', `/job/${number}`, null, 8000)
      if (r.state === 'linked') { job.state = 'linked'; job.name = r.name || ''; owners[number] = w.id; wr(FILE_O, owners); WA_LOCAL.installEvents.emit('online', { number, name: job.name }); WA_LOCAL.installEvents.emit('linked', { number, name: job.name }); return }
      if (r.state === 'failed' || r.state === 'none') { job.state = 'failed'; job.error = r.error || 'failed'; WA_LOCAL.installEvents.emit('failed', { number, error: job.error }); return }
    } catch {}
    if (Date.now() - t0 > 200_000) { job.state = 'failed'; job.error = 'timeout'; WA_LOCAL.installEvents.emit('failed', { number, error: job.error }); return }
    setTimeout(tick, 2000)
  }
  setTimeout(tick, 2000)
}

const router = {
  installEvents: WA_LOCAL.installEvents,
  isOnline: (n) => { const o = ownerOf(n); return o === 'local' ? WA_LOCAL.isOnline(n) : !!st.get(o)?.bots.get(n)?.online },
  isStopped: (n) => { const o = ownerOf(n); return o === 'local' ? WA_LOCAL.isStopped(n) : !!st.get(o)?.bots.get(n)?.stopped },
  getJob: (n) => mirror.get(n) || WA_LOCAL.getJob(n),
  listBots: () => [...WA_LOCAL.listBots(), ...remote().flatMap((w) => [...(st.get(w.id)?.bots.values() || [])].map((b) => ({ number: b.number, online: !!b.online, hasCreds: true, worker: w.id })))],
  async startInstall(number, who = '') {
    const o = owners[number] && W(owners[number]) ? W(owners[number]) : null
    const w = o && o.id !== 'local' ? o : (o ? W('local') : pick())
    if (!w) throw Object.assign(new Error('all servers are full'), { status: 503 })
    if (w.id === 'local') { mirror.delete(number); return WA_LOCAL.startInstall(number, who) }
    const r = await rcall(w, 'POST', '/install', { number, who })
    const job = { number, state: r.state, code: r.code || null, error: r.error || null, name: r.name || '', who, worker: w.id }
    mirror.set(number, job)
    if (r.state === 'failed') throw Object.assign(new Error(r.error || 'install failed'), { status: 500 })
    track(w, number, job)
    return job
  },
  cancelInstall(n) {
    const j = mirror.get(n)
    if (j) { const w = W(j.worker); mirror.delete(n); if (w) rcall(w, 'POST', '/cancel', { number: n }, 8000).catch(() => {}); return true }
    return WA_LOCAL.cancelInstall(n)
  },
  async stopBot(n) { const o = ownerOf(n); return o === 'local' ? WA_LOCAL.stopBot(n) : (await rcall(W(o), 'POST', '/stop', { number: n }), true) },
  reviveBot(n) { const o = ownerOf(n); if (o === 'local') return WA_LOCAL.reviveBot(n); rcall(W(o), 'POST', '/revive', { number: n }).catch(() => {}); return 'started' },
  async removeBot(n) { const o = ownerOf(n); if (o === 'local') await WA_LOCAL.removeBot(n); else await rcall(W(o), 'POST', '/remove', { number: n }); delete owners[n]; mirror.delete(n); wr(FILE_O, owners) },
}
return { router, start, hasRoom, rcall, pull: { auth: pullAuth, poll: pullPoll, result: pullResult }, workers: () => workers, status: () => workers.map((w) => ({ id: w.id, name: w.name, capacity: w.capacity, count: countOf(w), ok: w.id === 'local' ? true : !!st.get(w.id)?.ok })) }
})()
const WA = CL.router

/* ───── سيرفر عامل (Worker): يشغّل جلسات واتساب فقط ويستقبل أوامر من السيرفر الرئيسي ───── */
function startWorker() {
  const secret = process.env.VEX_WORKER_SECRET || '', port = Number(process.env.VEX_WORKER_PORT || 3200)
  const capacity = Number(process.env.VEX_WORKER_CAPACITY || 50)
  if (secret.length < 24) { console.error('[WORKER] VEX_WORKER_SECRET missing/too short'); return null }
  let seq = 0; const events = []
  for (const ev of ['loggedout']) WA_LOCAL.installEvents.on(ev, (data) => { events.push({ seq: ++seq, ev, data }); if (events.length > 200) events.shift() })
  const sign = (ts, p, body) => crypto.createHmac('sha256', secret).update(`${ts}\n${p}\n${body}`).digest('hex')
  const srv = http.createServer(async (req, res) => {
    const out = (code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
    try {
      let body = ''; for await (const c of req) { body += c; if (body.length > 4096) return out(413, { error: 'big' }) }
      const ts = String(req.headers['x-vex-ts'] || ''), sig = String(req.headers['x-vex-sig'] || '')
      const good = sign(ts, req.url, body)
      if (!ts || Math.abs(Date.now() - Number(ts)) > 60_000 || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return out(401, { error: 'auth' })
      const b = body ? JSON.parse(body) : {}
      const num = String(b.number || (req.url.match(/^\/job\/(\d+)/) || [])[1] || '')
      if (req.url.startsWith('/health')) {
        const since = Number(new URL(req.url, 'http://x').searchParams.get('since') || 0)
        const bots = WA_LOCAL.listBots().map((x) => ({ number: x.number, online: x.online, stopped: WA_LOCAL.isStopped(x.number) }))
        return out(200, { ok: true, count: bots.length, capacity, bots, seq, events: events.filter((e) => e.seq > since) })
      }
      if (req.method === 'POST' && req.url === '/install') {
        if (!/^\d{8,15}$/.test(num)) return out(400, { error: 'bad number' })
        if (WA_LOCAL.listBots().length >= capacity && !WA_LOCAL.listBots().some((x) => x.number === num)) return out(409, { error: 'full' })
        try { const j = await WA_LOCAL.startInstall(num, String(b.who || '')); return out(200, { state: j.state, code: j.code, error: j.error, name: j.name }) }
        catch (e) { return out(e.status || 500, { error: e.message }) }
      }
      if (req.method === 'GET' && req.url.startsWith('/job/')) { const j = WA_LOCAL.getJob(num); return out(200, j ? { state: j.state, code: j.code, error: j.error, name: j.name } : { state: 'none' }) }
      if (req.method === 'POST' && req.url === '/cancel') return out(200, { ok: WA_LOCAL.cancelInstall(num) })
      if (req.method === 'POST' && req.url === '/stop') return out(200, { ok: await WA_LOCAL.stopBot(num) })
      if (req.method === 'POST' && req.url === '/revive') return out(200, { r: WA_LOCAL.reviveBot(num) })
      if (req.method === 'POST' && req.url === '/remove') return out(200, { ok: (await WA_LOCAL.removeBot(num), true) })
      out(404, { error: 'not found' })
    } catch (e) { out(500, { error: String(e.message || e) }) }
  })
  srv.listen(port, '0.0.0.0', () => console.log('[WORKER] listening on', port, 'capacity', capacity))
  return srv
}


function startWorkerPull() {
  const base = String(process.env.VEX_WORKER_PULL || '').replace(/\/$/, ''), id = process.env.VEX_WORKER_ID || ''
  const secret = process.env.VEX_WORKER_SECRET || '', capacity = Number(process.env.VEX_WORKER_CAPACITY || 50)
  if (!/^https?:\/\//.test(base) || !id || secret.length < 24) { console.error('[WORKER] pull mode needs VEX_WORKER_PULL, VEX_WORKER_ID and VEX_WORKER_SECRET (24+ chars)'); return null }
  let seq = 0; const events = []
  WA_LOCAL.installEvents.on('loggedout', (data) => { events.push({ seq: ++seq, ev: 'loggedout', data }); if (events.length > 200) events.shift() })
  const sign = (ts, p, body) => crypto.createHmac('sha256', secret).update(`${ts}\n${p}\n${body}`).digest('hex')
  const post = async (p, obj, ms) => {
    const body = JSON.stringify(obj), ts = String(Date.now())
    const r = await fetch(base + p, { method: 'POST', body, signal: AbortSignal.timeout(ms), headers: { 'content-type': 'application/json', 'x-vex-id': id, 'x-vex-ts': ts, 'x-vex-sig': sign(ts, p, body), 'user-agent': 'ErenWorker/1' } })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }
  const handle = async (method, u, b) => {
    const num = String((b && b.number) || (u.match(/^\/job\/(\d+)/) || [])[1] || '')
    if (u.startsWith('/health')) {
      const since = Number(new URL(u, 'http://x').searchParams.get('since') || 0)
      const bots = WA_LOCAL.listBots().map((x) => ({ number: x.number, online: x.online, stopped: WA_LOCAL.isStopped(x.number) }))
      return [200, { ok: true, count: bots.length, capacity, bots, seq, events: events.filter((e) => e.seq > since) }]
    }
    if (method === 'POST' && u === '/install') {
      if (!/^\d{8,15}$/.test(num)) return [400, { error: 'bad number' }]
      if (WA_LOCAL.listBots().length >= capacity && !WA_LOCAL.listBots().some((x) => x.number === num)) return [409, { error: 'full' }]
      try { const j = await WA_LOCAL.startInstall(num, String((b && b.who) || '')); return [200, { state: j.state, code: j.code, error: j.error, name: j.name }] }
      catch (e) { return [e.status || 500, { error: e.message }] }
    }
    if (method === 'GET' && u.startsWith('/job/')) { const j = WA_LOCAL.getJob(num); return [200, j ? { state: j.state, code: j.code, error: j.error, name: j.name } : { state: 'none' }] }
    if (method === 'POST' && u === '/cancel') return [200, { ok: WA_LOCAL.cancelInstall(num) }]
    if (method === 'POST' && u === '/stop') return [200, { ok: await WA_LOCAL.stopBot(num) }]
    if (method === 'POST' && u === '/revive') return [200, { r: WA_LOCAL.reviveBot(num) }]
    if (method === 'POST' && u === '/remove') return [200, { ok: (await WA_LOCAL.removeBot(num), true) }]
    return [404, { error: 'not found' }]
  }
  let okOnce = false
  ;(async () => {
    for (;;) {
      try {
        const r = await post('/w/poll', {}, 40_000)
        if (!okOnce) { okOnce = true; console.log('[WORKER] connected to', base, 'as', id, 'capacity', capacity) }
        for (const c of r.cmds || []) {
          ;(async () => {
            let out
            try { out = await handle(String(c.method), String(c.p), c.body || {}) } catch (e) { out = [500, { error: String(e.message || e) }] }
            try { await post('/w/result', { cid: c.cid, status: out[0], json: out[1] }, 15_000) } catch {}
          })()
        }
      } catch (e) { if (okOnce) { console.error('[WORKER] link lost:', e.message); okOnce = false } await new Promise((r) => setTimeout(r, 3000)) }
    }
  })()
  return null
}

/* ───── موقع التنصيب kb: صفحات (تنصيب، إحصائيات، كيف يعمل، مساعدة) + حماية ───── */
const KB_CLEAN = (() => {
const DIALS=new Set("1 7 20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 60 61 62 63 64 65 66 81 82 84 86 90 91 92 93 94 95 98 212 213 216 218 220 221 222 223 224 225 226 227 228 229 230 231 232 233 234 235 236 237 238 239 240 241 242 243 244 245 248 249 250 251 252 253 254 255 256 257 258 260 261 262 263 264 265 266 267 268 269 290 291 297 298 299 350 351 352 353 354 355 356 357 358 359 370 371 372 373 374 375 376 377 378 380 381 382 383 385 386 387 389 420 421 423 500 501 502 503 504 505 506 507 508 509 590 591 592 593 594 595 596 597 598 599 670 672 673 674 675 676 677 678 679 680 681 682 683 685 686 687 688 689 690 691 692 850 852 853 855 856 880 886 960 961 962 963 964 965 966 967 968 970 971 972 973 974 975 976 977 992 993 994 995 996 998".split(" "));
function cleanNumber(raw,dial){
  let s=String(raw||"").slice(0,60).replace(/[\u0660-\u0669]/g,c=>c.charCodeAt(0)-0x660).replace(/[\u06F0-\u06F9]/g,c=>c.charCodeAt(0)-0x6F0).replace(/[\uFF10-\uFF19]/g,c=>c.charCodeAt(0)-0xFF10);
  const plus=/^[^\d]*[+\uFF0B]/.test(s);
  let d=s.replace(/\D/g,"");
  if(!d)return{ok:false,why:"empty"};
  let n;
  if(plus)n=d;
  else if(d.startsWith("00"))n=d.replace(/^0+/,"");
  else if(d.startsWith("0"))n=(dial||"")+d.replace(/^0+/,"");
  else if(dial&&d.startsWith(dial)&&d.length>=dial.length+7)n=d;
  else if(dial&&d.length<=10)n=dial+d;
  else n=d;
  let cc="";for(let i=3;i>=1;i--){if(DIALS.has(n.slice(0,i))){cc=n.slice(0,i);break}}
  if(!cc)return{ok:false,why:"country"};
  n=cc+n.slice(cc.length).replace(/^0+/,"");
  if(n.length<8||n.length>15)return{ok:false,why:"length",number:n};
  if(/^(\d)\1+$/.test(n.slice(cc.length)))return{ok:false,why:"pattern"};
  return{ok:true,number:n,cc};
}

return cleanNumber
})()
const KB = global.kb || {}
const KB_DIR = path.join(CFG.ROOT, 'assets', 'kb')
const KB_LOG = path.join(CFG.DATA, 'kb-installs.json')
const KB_PAGES = { '/': 'index.html', '/index.html': 'index.html', '/stats': 'stats.html', '/how': 'how.html', '/help': 'help.html' }
const KB_ASSETS = { '/kb.css': ['kb.css', 'text/css; charset=utf-8'], '/kb.js': ['kb.js', 'application/javascript; charset=utf-8'], '/og.png': ['og.png', 'image/png'] }
const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url><loc>https://kb.vexeldev.bond/</loc><changefreq>weekly</changefreq><priority>1.0</priority><xhtml:link rel="alternate" hreflang="ar" href="https://kb.vexeldev.bond/"/><xhtml:link rel="alternate" hreflang="en" href="https://kb.vexeldev.bond/"/><xhtml:link rel="alternate" hreflang="x-default" href="https://kb.vexeldev.bond/"/></url>
<url><loc>https://kb.vexeldev.bond/how</loc><changefreq>monthly</changefreq><priority>0.9</priority><xhtml:link rel="alternate" hreflang="ar" href="https://kb.vexeldev.bond/how"/><xhtml:link rel="alternate" hreflang="en" href="https://kb.vexeldev.bond/how"/><xhtml:link rel="alternate" hreflang="x-default" href="https://kb.vexeldev.bond/how"/></url>
<url><loc>https://kb.vexeldev.bond/help</loc><changefreq>monthly</changefreq><priority>0.8</priority><xhtml:link rel="alternate" hreflang="ar" href="https://kb.vexeldev.bond/help"/><xhtml:link rel="alternate" hreflang="en" href="https://kb.vexeldev.bond/help"/><xhtml:link rel="alternate" hreflang="x-default" href="https://kb.vexeldev.bond/help"/></url>
<url><loc>https://kb.vexeldev.bond/stats</loc><changefreq>daily</changefreq><priority>0.6</priority><xhtml:link rel="alternate" hreflang="ar" href="https://kb.vexeldev.bond/stats"/><xhtml:link rel="alternate" hreflang="en" href="https://kb.vexeldev.bond/stats"/><xhtml:link rel="alternate" hreflang="x-default" href="https://kb.vexeldev.bond/stats"/></url>
</urlset>`
const KB_HOSTS = new Set(['kb.vexeldev.bond', 'localhost', '127.0.0.1'])
const KB_SCRIPTED = /(curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|scrapy|libwww|go-http-client|java\/|apache-httpclient|okhttp|axios\/|node-fetch|undici|got \(|headlesschrome|phantomjs|selenium|playwright|puppeteer|httrack|nikto|sqlmap|masscan|zgrab|nmap)/i
const KB_TRAP = /^\/(\.env|\.git|wp-|wordpress|phpmyadmin|xmlrpc|admin|config\.|backup|server-status|actuator|cgi-bin|vendor)/i

function kbLog() { try { return JSON.parse(fs.readFileSync(KB_LOG, 'utf8')) } catch { return null } }
function kbLogAdd(t) { const a = kbLog() || []; a.push(t); try { fs.mkdirSync(CFG.DATA, { recursive: true }); fs.writeFileSync(KB_LOG, JSON.stringify(a.slice(-20000))) } catch {} }

function startSupbot() {
  const port = Number(process.env.VEX_SUPBOT_PORT || 3400)
  if (!kbLog()) { try { fs.writeFileSync(KB_LOG, JSON.stringify(Object.values(DB.get().bots || {}).map((b) => b.created).filter(Boolean))) } catch {} }
  WA_LOCAL.installEvents.on('linked', () => kbLogAdd(Date.now()))
  const ipHits = new Map(), numHits = new Map(), blocked = new Map(), apiHits = new Map(), pending = new Map()
  const slide = (m, key, win, max) => { const now = Date.now(), a = (m.get(key) || []).filter((t) => now - t < win); if (a.length >= max) { m.set(key, a); return true } a.push(now); m.set(key, a); return false }
  setInterval(() => { const now = Date.now(); for (const [k, v] of blocked) if (v < now) blocked.delete(k); for (const m of [ipHits, numHits, apiHits]) for (const [k, a] of m) if (!a.some((t) => now - t < 3600_000)) m.delete(k); for (const [k, t] of pending) if (now - t > 240_000) pending.delete(k) }, 60_000).unref?.()
  const ipOf = (req) => { const r = req.socket.remoteAddress || ''; const local = r === '127.0.0.1' || r === '::1' || r === '::ffff:127.0.0.1'; return String((local && (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'])) || r).split(',')[0].trim() }
  const strike = (ip, n = 1) => { const a = (ipHits.get('s:' + ip) || 0) + n; ipHits.set('s:' + ip, a); if (a >= 6) { blocked.set(ip, Date.now() + 30 * 60_000); ipHits.delete('s:' + ip) } }
  let cache = null
  const stats = () => {
    if (cache && Date.now() - cache.t < 5000) return cache.v
    const bots = WA.listBots(), now = Date.now(), log = kbLog() || []
    const day = (t) => new Date(t + 2 * 3600_000).toISOString().slice(0, 10)
    const days = []; for (let i = 13; i >= 0; i--) days.push({ d: day(now - i * 86400_000), n: 0 })
    for (const t of log) { const x = days.find((d) => d.d === day(t)); if (x) x.n++ }
    const v = { total: bots.length, online: bots.filter((b) => b.online).length, today: days[13].n, servers: CL.workers().filter((w) => w.enabled !== false).length, plugins: Object.keys(global.plugins || {}).length, uptime: Math.round(process.uptime()), days, pool: CL.status().map((w, i) => ({ name: 'Server ' + (i + 1), used: w.count, cap: w.capacity, ok: w.ok })) }
    cache = { t: Date.now(), v }; return v
  }
  const POW_KEY = crypto.randomBytes(32), powUsed = new Map()
  const powSign = (c) => crypto.createHmac('sha256', POW_KEY).update(c).digest('hex').slice(0, 24)
  const powNew = () => { const c = Date.now() + '.' + crypto.randomBytes(8).toString('hex'); return c + '.' + powSign(c) }
  async function verifyTs(token) {
    const p = String(token || '').split(':'); if (p.length !== 2 || token.length > 120) return false
    const parts = p[0].split('.'); if (parts.length !== 3) return false
    const sig = powSign(parts[0] + '.' + parts[1]); if (sig.length !== parts[2].length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(parts[2]))) return false
    const age = Date.now() - Number(parts[0]); if (!(age > 300 && age < 15 * 60_000)) return false
    if (powUsed.has(p[0])) return false
    const h = crypto.createHash('sha256').update(token).digest(); if (h[0] !== 0 || h[1] !== 0) return false
    powUsed.set(p[0], Date.now()); for (const [k, t] of powUsed) if (Date.now() - t > 20 * 60_000) powUsed.delete(k)
    return true
  }
  const SEC = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'self'; script-src 'self'; frame-src 'none'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" }
  const srv = http.createServer(async (req, res) => {
    const ip = ipOf(req), url = req.url.split('?')[0]
    const out = (code, o) => { res.writeHead(code, { ...SEC, 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); res.end(JSON.stringify(o)) }
    try {
      if (req.method === 'POST' && (url === '/w/poll' || url === '/w/result')) {
        let wb = ''; for await (const c of req) { wb += c; if (wb.length > 200_000) return out(413, { error: 'big' }) }
        const w = CL.pull.auth(String(req.headers['x-vex-id'] || ''), String(req.headers['x-vex-ts'] || ''), url, wb, String(req.headers['x-vex-sig'] || ''))
        if (!w) { strike(ip, 2); return out(401, { error: 'auth' }) }
        let b2 = {}; try { b2 = JSON.parse(wb || '{}') } catch {}
        if (url === '/w/poll') return out(200, { cmds: await CL.pull.poll(w) })
        CL.pull.result(w, String(b2.cid || ''), Number(b2.status || 500), b2.json); return out(200, { ok: true })
      }
      if ((blocked.get(ip) || 0) > Date.now()) return out(429, { error: 'blocked', key: 'e_rate' })
      if (KB_TRAP.test(url)) { strike(ip, 3); res.writeHead(404, SEC); return res.end('Not found') }
      const ua = req.headers['user-agent'] || ''
      if (!ua || KB_SCRIPTED.test(ua)) { strike(ip, 2); res.writeHead(403, { ...SEC, 'content-type': 'text/plain' }); return res.end('Use a regular browser.') }
      if (req.method === 'GET' && (KB_PAGES[url] || KB_ASSETS[url])) {
        if (slide(apiHits, 'p:' + ip, 60_000, 150)) { strike(ip); return out(429, { error: 'slow down', key: 'e_rate' }) }
        const asset = KB_ASSETS[url]
        const file = path.join(KB_DIR, asset ? asset[0] : KB_PAGES[url])
        let data = asset && asset[1] === 'image/png' ? fs.readFileSync(file) : fs.readFileSync(file, 'utf8')
        if (!asset) data = data.replace('__CC__', String(req.headers['cf-ipcountry'] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))
        res.writeHead(200, { ...SEC, 'content-type': asset ? asset[1] : 'text/html; charset=utf-8', 'cache-control': asset ? 'no-cache' : 'no-store' })
        return res.end(data)
      }
      if (url === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://kb.vexeldev.bond/sitemap.xml\n') }
      if (url === '/765bf709db448cf672ab17e939b83e0b.txt') { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('765bf709db448cf672ab17e939b83e0b') }
      if (url === '/sitemap.xml') { res.writeHead(200, { ...SEC, 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' }); return res.end(SITEMAP_XML) }
      if (url.startsWith('/api/')) {
        if (slide(apiHits, 'a:' + ip, 60_000, 90)) { strike(ip); return out(429, { error: 'slow down', key: 'e_rate' }) }
        const sf = req.headers['sec-fetch-site']; if (sf && !['same-origin', 'none'].includes(sf)) { strike(ip, 2); return out(403, { error: 'blocked' }) }
        if (req.method === 'POST') { const o = req.headers.origin; if (o) { let h = ''; try { h = new URL(o).hostname } catch {} if (!KB_HOSTS.has(h)) { strike(ip, 2); return out(403, { error: 'blocked' }) } } }
        if (req.method === 'GET' && url === '/api/stats') return out(200, stats())
        if (req.method === 'GET' && url === '/api/pow') { if (slide(ipHits, 'w:' + ip, 3600_000, 40)) { strike(ip); return out(429, { error: 'rate', key: 'e_rate' }) } return out(200, { c: powNew() }) }
        let body = ''; for await (const c of req) { body += c; if (body.length > 2048) { strike(ip); return out(413, { error: 'big' }) } }
        let b = {}; try { b = body ? JSON.parse(body) : {} } catch { return out(400, { error: 'bad' }) }
        if (req.method === 'POST' && url === '/api/install') {
          if (b.hp) { strike(ip, 3); return out(400, { error: 'bad', key: 'e_check' }) }
          if (!(Number(b.t) >= 1500)) { strike(ip); return out(400, { error: 'bad', key: 'e_check' }) }
          const r = KB_CLEAN(String(b.number || ''), '')
          if (!r.ok) return out(400, { error: 'bad number', key: 'e_bad' })
          const number = r.number
          if (DB.get().settings.maintenance || DB.get().settings.installs === false) return out(503, { error: 'paused', key: 'e_paused' })
          if (!CL.hasRoom()) return out(503, { error: 'full', key: 'e_full' })
          if (false) { strike(ip, 2); return out(400, { error: 'check', key: 'e_check' }) }
          if (pending.size >= 10 && !pending.has(number)) return out(503, { error: 'busy', key: 'e_busy' })
          if (slide(ipHits, 'i:' + ip, 3600_000, 4) || slide(numHits, number, 3600_000, 3)) return out(429, { error: 'rate', key: 'e_rate' })
          pending.set(number, Date.now())
          try { const j = await WA.startInstall(number, 'web'); return out(200, { state: j.state, code: j.code }) }
          catch (e) { pending.delete(number); return out(e.status === 409 ? 409 : (e.status === 503 ? 503 : 500), { error: 'failed', key: e.status === 409 ? 'e_exists' : (e.status === 503 ? 'e_busy' : 'm_err') }) }
        }
        const m = url.match(/^\/api\/job\/(\d{8,15})$/)
        if (req.method === 'GET' && m) { const j = WA.getJob(m[1]); if (!j || j.state === 'linked' || j.state === 'failed') pending.delete(m[1]); return out(200, { state: j ? j.state : 'none' }) }
        if (req.method === 'POST' && url === '/api/cancel') { const n = String(b.number || '').replace(/\D/g, ''); pending.delete(n); WA.cancelInstall(n); return out(200, { ok: true }) }
        return out(404, { error: 'not found' })
      }
      res.writeHead(404, { ...SEC, 'content-type': 'text/html; charset=utf-8' })
      res.end('<!doctype html><meta charset="utf-8"><title>Not found</title><body style="font:16px Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center"><p>Page not found. <a href="/">Back to the installer</a></p>')
    } catch (e) { try { out(500, { error: 'server' }) } catch {} }
  })
  srv.listen(port, '127.0.0.1', () => console.log('[SUPBOT] listening on 127.0.0.1:' + port))
  return srv
}

/* ════════ lib/i18n.js — اللغة (English / العربية) ════════ */
const I18N = (() => {
const AR = {
"ᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈": "بوتاتك",
"ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ ᥒ᥆ᥕ": "المتصل الآن",
"ρᥣᥲᥒ": "الباقة",
"᥉ᥱꭇ᥎𝗂ᥴᥱ": "الخدمة",
"ᥴ᥆ᥒ𝗍ꭇ᥆ᥣ ρᥲᥒᥱᥣ": "لوحة التحكم",
"ᥲᥒ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ ꭇᥙᥒᥒ𝗂ᥒ𝗀 𝖿᥆ꭇ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ, ᥕᥲ𝗂𝗍 ᥲ m᥆mᥱᥒ𝗍.": "يوجد تنصيب جارٍ لهذا الرقم، انتظر قليلا.",
"𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥲᥒժ ᥆ᥒᥣ𝗂ᥒᥱ.": "هذا الرقم منصّب ومتصل بالفعل.",
"𝗍һ𝗂𐑈 𝗂𐑈 𝗍һᥱ mᥲ𝗂ᥒ ᑲ᥆𝗍 ᥒᥙmᑲᥱꭇ.": "هذا رقم البوت الرئيسي.",
"𝗍һᥱ mᥲ𝗂ᥒ ᑲ᥆𝗍 𝗂𐑈 ᥒ᥆𝗍 ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ ꭇ𝗂𝗀һ𝗍 ᥒ᥆ᥕ, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ ᥉һ᥆ꭇ𝗍ᥣᥡ.": "البوت الرئيسي غير متصل الآن، حاول بعد قليل.",
"ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 ᥴꭇᥱᥲ𝗍ᥱ 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ, ᥴһᥱᥴƙ 𝗍һᥱ ᥒᥙmᑲᥱꭇ ᥲᥒժ 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.": "تعذر إنشاء كود الربط، تحقق من الرقم وحاول مرة أخرى.",
"𝗍һᥱ ᥴ᥆ժᥱ ᥱxρ𝗂ꭇᥱժ. ꭇᥱ𝗊ᥙᥱ᥉𝗍 ᥲ ᥒᥱᥕ ᥴ᥆ժᥱ.": "انتهت صلاحية الكود. اطلب كودا جديدا.",
"ᥕһᥲ𝗍᥉ᥲρρ ꭇᥱȷᥱᥴ𝗍ᥱժ 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.": "رفض واتساب الربط، حاول مرة أخرى.",
"ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍 𝖿ꭇ᥆m 𝗍һᥱ ժᥱ᥎𝗂ᥴᥱ.": "تم تسجيل الخروج من الجهاز.",
"𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥱꭇꭇ᥆ꭇ:": "خطأ في التنصيب:",
"𝗍һᥱ ᥴ᥆ժᥱ ꭇᥱ𝗊ᥙᥱ᥉𝗍 𝗍𝗂mᥱժ ᥆ᥙ𝗍, 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ.": "انتهت مهلة طلب الكود، حاول مرة أخرى.",
"🏠 mᥲ𝗂ᥒ mᥱᥒᥙ": "🏠 القائمة الرئيسية",
"🔙 ᑲᥲᥴƙ": "🔙 رجوع",
"👑 ժᥱ᥎ᥱᥣ᥆ρᥱꭇ": "👑 مطور",
"🆓 𝖿ꭇᥱᥱ": "🆓 مجاني",
"🟢 ᥆ᥒᥣ𝗂ᥒᥱ": "🟢 متصل",
"⏸ ᥉𝗍᥆ρρᥱժ": "⏸ متوقف",
"🔴 ᥆𝖿𝖿ᥣ𝗂ᥒᥱ": "🔴 غير متصل",
"᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝖿𝗂ꭇ᥉𝗍": "اشترك أولا",
"𝗍᥆ ᥙ᥉ᥱ 𝗍һᥱ ᥉ᥱꭇ᥎𝗂ᥴᥱ, ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝗍᥆ 𝗍һᥱ 𝖿᥆ᥣᥣ᥆ᥕ𝗂ᥒ𝗀 ᥴһᥲᥒᥒᥱᥣ𐑈 𝗍һᥱᥒ ρꭇᥱ᥉𐑈 “᥎ᥱꭇ𝗂𝖿ᥡ”.": "للاستفادة من الخدمة، اشترك في القنوات التالية ثم اضغط “تحقق”.",
"✅ 𝗂 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱժ": "✅ تم الاشتراك",
"𝗂 ᥲm 𝗍һᥱ": "أنا بوت",
"ᑲ᥆𝗍, 𝗂 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥡ᥆ᥙꭇ ᥆ᥕᥒ ᥕһᥲ𝗍᥉ᥲρρ ᑲ᥆𝗍 𝗂ᥒ ᥲ m𝗂ᥒᥙ𝗍ᥱ.": "، أنصّب لك بوت واتساب الخاص بك في دقيقة.",
"🤖 ᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈:": "🤖 بوتاتك:",
"᥆ᥒᥣ𝗂ᥒᥱ)": "متصل)",
"💳 ρᥣᥲᥒ:": "💳 الباقة:",
"ᥴһ᥆᥆᥉ᥱ 𝖿ꭇ᥆m 𝗍һᥱ ᑲᥙ𝗍𝗍᥆ᥒ𐑈 👇": "اختر من الأزرار 👇",
"🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍": "🚀 تنصيب بوت جديد",
"📱 mᥡ ᑲ᥆𝗍𐑈": "📱 بوتاتي",
"👤 mᥡ ᥲᥴᥴ᥆ᥙᥒ𝗍": "👤 حسابي",
"🎁 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈": "🎁 ادعُ أصدقاءك",
"📊 ᥉ᥱꭇ᥎𝗂ᥴᥱ ᥉𝗍ᥲ𝗍ᥙ𐑈": "📊 حالة الخدمة",
"❓ һᥱᥣρ": "❓ مساعدة",
"🌐 ᥕᥱᑲ᥉𝗂𝗍ᥱ": "🌐 الموقع",
"📢 ᥴһᥲᥒᥒᥱᥣ": "📢 القناة",
"💬 ժᥱ᥎ᥱᥣ᥆ρᥱꭇ": "💬 المطور",
"👑 ᥴ᥆ᥒ𝗍ꭇ᥆ᥣ ρᥲᥒᥱᥣ": "👑 لوحة التحكم",
"𝗍һᥱ ᥉ᥱꭇ᥎𝗂ᥴᥱ 𝗂𐑈 ᥙᥒժᥱꭇ mᥲ𝗂ᥒ𝗍ᥱᥒᥲᥒᥴᥱ": "الخدمة تحت الصيانة",
"ᥕᥱ ᥲꭇᥱ ᥕ᥆ꭇƙ𝗂ᥒ𝗀 ᥆ᥒ 𝗂mρꭇ᥆᥎ᥱmᥱᥒ𝗍𐑈, ᥴ᥆mᥱ ᑲᥲᥴƙ ᥉һ᥆ꭇ𝗍ᥣᥡ.": "نعمل على تحسينات، عد بعد قليل.",
"𝗂ᥒ᥉𝗍ᥲᥣᥣ𝗂ᥒ𝗀 𝗂𐑈 𝗍ᥱmρ᥆ꭇᥲꭇ𝗂ᥣᥡ ᥉𝗍᥆ρρᥱժ": "التنصيب متوقف مؤقتا",
"𝗍һᥱ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥉𝗍᥆ρρᥱժ 𝗂ᥒ᥉𝗍ᥲᥣᥣ𐑈 𝖿᥆ꭇ ᥒ᥆ᥕ.": "أوقف المطور التنصيب حاليا.",
"ᥡ᥆ᥙ ꭇᥱᥲᥴһᥱժ 𝗍һᥱ ᥣ𝗂m𝗂𝗍": "وصلت إلى الحد الأقصى",
"ᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈:": "بوتاتك:",
"ժᥱᥣᥱ𝗍ᥱ ᥲ ᑲ᥆𝗍 𝗍᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲᥒ᥆𝗍һᥱꭇ": "احذف بوتا لتنصيب بوت آخر",
"💎 ꭇᥱ𝗊ᥙᥱ᥉𝗍 ᥎𝗂ρ": "💎 اطلب VIP",
"𝗍һᥱ ᥉ᥱꭇ᥎ᥱꭇ 𝗂𐑈 𝖿ᥙᥣᥣ": "الخادم ممتلئ",
"𝗍һᥱ mᥲx𝗂mᥙm ᥒᥙmᑲᥱꭇ ᥆𝖿 ᑲ᥆𝗍𐑈 ᥕᥲ𐑈 ꭇᥱᥲᥴһᥱժ.": "تم الوصول إلى الحد الأقصى لعدد البوتات.",
"𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍": "تنصيب بوت جديد",
"᥉ᥱᥒժ 𝗍һᥱ": "أرسل",
"ᥕһᥲ𝗍᥉ᥲρρ ᥒᥙmᑲᥱꭇ": "رقم واتساب",
"ᥡ᥆ᥙ ᥕᥲᥒ𝗍 𝗍᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗍һᥱ ᑲ᥆𝗍 ᥆ᥒ, ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ.": "الذي تريد تنصيب البوت عليه، مع رمز الدولة.",
"ᥕꭇ𝗂𝗍ᥱ 𝗂𝗍 𝗂ᥒ ᥲᥒᥡ 𝖿᥆ꭇmᥲ𝗍 (ᥕ𝗂𝗍һ + ᥆ꭇ ᥉ρᥲᥴᥱ𐑈 ᥆ꭇ ժᥲ᥉һᥱ𐑈) ᥲᥒժ 𝗂 ᥕ𝗂ᥣᥣ ᥴᥣᥱᥲᥒ 𝗂𝗍 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴᥲᥣᥣᥡ ✨": "اكتبه بأي صيغة (مع + أو مسافات أو شرطات) وسأنظفه تلقائيا ✨",
"ᥱxᥲmρᥣᥱ:": "مثال:",
"❌ ᥴᥲᥒᥴᥱᥣ": "❌ إلغاء",
"⚠️ 𝗂ᥒ᥎ᥲᥣ𝗂ժ ᥒᥙmᑲᥱꭇ. ᥕꭇ𝗂𝗍ᥱ 𝗍һᥱ 𝖿ᥙᥣᥣ ᥒᥙmᑲᥱꭇ ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ, ᥣ𝗂ƙᥱ": "⚠️ رقم غير صالح. اكتب الرقم كاملا مع رمز الدولة، مثل",
"(ᥡ᥆ᥙ ᥴᥲᥒ ᥕꭇ𝗂𝗍ᥱ 𝗂𝗍 𝗂ᥒ ᥲᥒᥡ 𝖿᥆ꭇmᥲ𝗍, ᥣ𝗂ƙᥱ": "(يمكنك كتابته بأي صيغة، مثل",
"ᥲᥒժ 𝗂 ᥕ𝗂ᥣᥣ ᥴᥣᥱᥲᥒ 𝗂𝗍 𝖿᥆ꭇ ᥡ᥆ᥙ)": "وسأنظفه لك)",
"⛔ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᑲᥡ ᥲᥒ᥆𝗍һᥱꭇ ᥙ᥉ᥱꭇ.": "⛔ هذا الرقم منصّب بالفعل لدى مستخدم آخر.",
"✅ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ 𝖿᥆ꭇ ᥡ᥆ᥙ. mᥲᥒᥲ𝗀ᥱ 𝗂𝗍 𝖿ꭇ᥆m “mᥡ ᑲ᥆𝗍𐑈”.": "✅ هذا الرقم منصّب لك بالفعل. أدره من “بوتاتي”.",
"ᥴꭇᥱᥲ𝗍𝗂ᥒ𝗀 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ…": "جارٍ إنشاء كود الربط…",
"mᥲᥡ 𝗍ᥲƙᥱ ᥙρ 𝗍᥆ ᥲ m𝗂ᥒᥙ𝗍ᥱ.": "قد يستغرق حتى دقيقة.",
"ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ": "كود الربط",
"𝟏️⃣ ᥆ρᥱᥒ ᥕһᥲ𝗍᥉ᥲρρ ← ⋮ ←": "1️⃣ افتح واتساب ← ⋮ ←",
"ᥣ𝗂ᥒƙᥱժ ժᥱ᥎𝗂ᥴᥱ𐑈": "الأجهزة المرتبطة",
"ᥣ𝗂ᥒƙ ᥲ ժᥱ᥎𝗂ᥴᥱ": "ربط جهاز",
"ᥣ𝗂ᥒƙ ᥕ𝗂𝗍һ ρһ᥆ᥒᥱ ᥒᥙmᑲᥱꭇ 𝗂ᥒ᥉𝗍ᥱᥲժ": "الربط برقم الهاتف بدلا من ذلك",
"𝟑️⃣ ᥱᥒ𝗍ᥱꭇ 𝗍һᥱ ᥴ᥆ժᥱ ᥲᑲ᥆᥎ᥱ": "3️⃣ أدخل الكود أعلاه",
"⏱ ᥎ᥲᥣ𝗂ժ 𝖿᥆ꭇ ᥲᑲ᥆ᥙ𝗍 𝗍ᥕ᥆ m𝗂ᥒᥙ𝗍ᥱ𐑈 — 𝗂 ᥕ𝗂ᥣᥣ 𝗍ᥱᥣᥣ ᥡ᥆ᥙ ᥲ𐑈 ᥉᥆᥆ᥒ ᥲ𐑈 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 𝗂𐑈 ժ᥆ᥒᥱ ✅": "⏱ صالح لمدة دقيقتين تقريبا، وسأخبرك فور اكتمال الربط ✅",
"📋 ᥴ᥆ρᥡ 𝗍һᥱ ᥴ᥆ժᥱ": "📋 نسخ الكود",
"🔄 ᥒᥱᥕ ᥴ᥆ժᥱ": "🔄 كود جديد",
"ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 𝖿𝗂ᥒ𝗂᥉һ 𝗍һᥱ 𝗂ᥒ᥉𝗍ᥲᥣᥣ": "تعذر إكمال التنصيب",
"🔄 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ": "🔄 حاول مرة أخرى",
"ᥡ᥆ᥙꭇ 𝖿ꭇ𝗂ᥱᥒժ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥲ ᑲ᥆𝗍 𝗍һꭇ᥆ᥙ𝗀һ ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ!": "صديقك نصّب بوتا عبر رابطك!",
"ᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈 ᥣ𝗂m𝗂𝗍 𝗂ᥒᥴꭇᥱᥲ᥉ᥱժ ᑲᥡ +𝟏": "زاد حد بوتاتك بمقدار +1",
"᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ:": "دعوات ناجحة:",
"𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣᥣᥡ!": "تم التنصيب بنجاح!",
"ᥡ᥆ᥙꭇ ᑲ᥆𝗍 𝗂𐑈 ꭇᥙᥒᥒ𝗂ᥒ𝗀 ᥒ᥆ᥕ 🟢": "بوتك يعمل الآن 🟢",
"᥉ᥱᥒժ": "أرسل",
"𝗂ᥒ ᥲᥒᥡ ᥴһᥲ𝗍 𝗍᥆ ᥉ᥱᥱ 𝗍һᥱ ᥴ᥆mmᥲᥒժ𐑈.": "في أي محادثة لعرض الأوامر.",
"⚙️ mᥲᥒᥲ𝗀ᥱ 𝗍һᥱ ᑲ᥆𝗍": "⚙️ إدارة البوت",
"🏠 һ᥆mᥱ": "🏠 الرئيسية",
"ᥡ᥆ᥙꭇ ᑲ᥆𝗍 ᥕᥲ𐑈 ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍": "تم تسجيل خروج بوتك",
"𝗂𝗍 ᥕᥲ𐑈 ꭇᥱm᥆᥎ᥱժ 𝖿ꭇ᥆m ᥡ᥆ᥙꭇ ᥲᥴᥴ᥆ᥙᥒ𝗍. ᥡ᥆ᥙ ᥴᥲᥒ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗂𝗍 ᥲ𝗀ᥲ𝗂ᥒ.": "تمت إزالته من حسابك. يمكنك تنصيبه مرة أخرى.",
"🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ𝗀ᥲ𝗂ᥒ": "🚀 تنصيب مرة أخرى",
"𝗍һᥱ ᥆ρᥱꭇᥲ𝗍𝗂᥆ᥒ ᥱᥒժᥱժ, ᥉𝗍ᥲꭇ𝗍 ᥆᥎ᥱꭇ.": "انتهت العملية، ابدأ من جديد.",
"mᥡ ᑲ᥆𝗍𐑈": "بوتاتي",
"ᥡ᥆ᥙ ժ᥆ ᥒ᥆𝗍 һᥲ᥎ᥱ ᥲᥒᥡ ᑲ᥆𝗍 ᥡᥱ𝗍.": "ليس لديك أي بوت بعد.",
"➕ ᥒᥱᥕ 𝗂ᥒ᥉𝗍ᥲᥣᥣ": "➕ تنصيب جديد",
"𝗍ᥲρ ᥲ ᑲ᥆𝗍 𝗍᥆ mᥲᥒᥲ𝗀ᥱ 𝗂𝗍.": "اضغط على بوت لإدارته.",
"𝗍һᥱ ᑲ᥆𝗍 ժ᥆ᥱ𐑈 ᥒ᥆𝗍 ᥱx𝗂᥉𝗍 ᥆ꭇ ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.": "البوت غير موجود أو ليس لديك صلاحية.",
"📞 ᥒᥙmᑲᥱꭇ:": "📞 الرقم:",
"📡 ᥉𝗍ᥲ𝗍ᥙ𐑈:": "📡 الحالة:",
"⏱ ꭇᥙᥒᥒ𝗂ᥒ𝗀 ᥉𝗂ᥒᥴᥱ:": "⏱ يعمل منذ:",
"📅 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ:": "📅 تاريخ التنصيب:",
"👤 ᥆ᥕᥒᥱꭇ:": "👤 المالك:",
"▶️ ᥉𝗍ᥲꭇ𝗍": "▶️ تشغيل",
"⏸ ᥉𝗍᥆ρ": "⏸ إيقاف",
"🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍": "🔄 إعادة تشغيل",
"✏️ ꭇᥱᥒᥲmᥱ": "✏️ تغيير الاسم",
"🔑 ꭇᥱ-ρᥲ𝗂ꭇ": "🔑 إعادة الربط",
"🗑 ժᥱᥣᥱ𝗍ᥱ ᑲ᥆𝗍": "🗑 حذف البوت",
"ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.": "ليس لديك صلاحية.",
"ᥒ᥆ ᥉ᥲ᥎ᥱժ ᥉ᥱ᥉᥉𝗂᥆ᥒ, ᥙ᥉ᥱ “ꭇᥱ-ρᥲ𝗂ꭇ”.": "لا توجد جلسة محفوظة، استخدم “إعادة الربط”.",
"⏳ ᥲᥣꭇᥱᥲժᥡ ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀": "⏳ قيد التشغيل بالفعل",
"▶️ ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀…": "▶️ جارٍ التشغيل…",
"ᥒ᥆ ᥉ᥲ᥎ᥱժ ᥉ᥱ᥉᥉𝗂᥆ᥒ.": "لا توجد جلسة محفوظة.",
"🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀…": "🔄 جارٍ إعادة التشغيل…",
"ժᥱᥣᥱ𝗍ᥱ 𝗍һᥱ ᑲ᥆𝗍?": "حذف البوت؟",
"𝗂𝗍 ᥕ𝗂ᥣᥣ ᑲᥱ ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍 ᥆𝖿 ᥕһᥲ𝗍᥉ᥲρρ ᥲᥒժ 𝗂𝗍𐑈 ᥉ᥱ᥉᥉𝗂᥆ᥒ ժᥱᥣᥱ𝗍ᥱժ ρᥱꭇmᥲᥒᥱᥒ𝗍ᥣᥡ.": "سيتم تسجيل خروجه من واتساب وحذف جلسته نهائيا.",
"✅ ᥡᥱ𐑈, ժᥱᥣᥱ𝗍ᥱ": "✅ نعم، احذف",
"↩️ ᥙᥒժ᥆": "↩️ تراجع",
"🗑 ժᥱᥣᥱ𝗍ᥱժ": "🗑 تم الحذف",
"ꭇᥱᥒᥲmᥱ 𝗍һᥱ ᑲ᥆𝗍": "تغيير اسم البوت",
"᥉ᥱᥒժ 𝗍һᥱ ᥒᥱᥕ ᥒᥲmᥱ (ᥙρ 𝗍᥆ 𝟐𝟒 ᥴһᥲꭇᥲᥴ𝗍ᥱꭇ𐑈).": "أرسل الاسم الجديد (حتى 24 حرفا).",
"↩️ ᥴᥲᥒᥴᥱᥣ": "↩️ إلغاء",
"⚠️ 𝗂ᥒ᥎ᥲᥣ𝗂ժ ᥒᥲmᥱ.": "⚠️ اسم غير صالح.",
"ꭇᥱ-ρᥲ𝗂ꭇ 𝗍һᥱ ᑲ᥆𝗍?": "إعادة ربط البوت؟",
"𝗍һᥱ ᥴᥙꭇꭇᥱᥒ𝗍 ᥉ᥱ᥉᥉𝗂᥆ᥒ ᥕ𝗂ᥣᥣ ᑲᥱ ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍, 𝗍һᥱᥒ ᥡ᥆ᥙ 𝗀ᥱ𝗍 ᥲ ᥒᥱᥕ ᥴ᥆ժᥱ 𝗍᥆ ρᥲ𝗂ꭇ 𝗂𝗍 𝖿ꭇ᥆m ᥉ᥴꭇᥲ𝗍ᥴһ.": "سيتم تسجيل خروج الجلسة الحالية، ثم تحصل على كود جديد لربطه من الصفر.",
"✅ ᥴ᥆ᥒ𝗍𝗂ᥒᥙᥱ": "✅ متابعة",
"mᥡ ᥲᥴᥴ᥆ᥙᥒ𝗍": "حسابي",
"🆔 𝗂ժ:": "🆔 المعرّف:",
"📛 ᥒᥲmᥱ:": "📛 الاسم:",
"🤖 ᑲ᥆𝗍𐑈:": "🤖 البوتات:",
"🎁 𝗂ᥒ᥎𝗂𝗍ᥱ ᑲ᥆ᥒᥙ𐑈: +": "🎁 مكافأة الدعوات: +",
"📅 ȷ᥆𝗂ᥒᥱժ:": "📅 تاريخ الانضمام:",
"💎 ᥙρ𝗀ꭇᥲժᥱ 𝗍᥆ ᥎𝗂ρ": "💎 الترقية إلى VIP",
"𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈": "ادعُ أصدقاءك",
"ᥱ᥎ᥱꭇᥡ 𝖿ꭇ𝗂ᥱᥒժ ᥕһ᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ𐑈 ᥲ ᑲ᥆𝗍 𝗍һꭇ᥆ᥙ𝗀һ ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ =": "كل صديق ينصّب بوتا عبر رابطك =",
"ᑲ᥆𝗍 ᥣ𝗂m𝗂𝗍 𝖿᥆ꭇ ᥡ᥆ᥙ (ᥙρ 𝗍᥆ +𝟓).": "بوت إضافي في حدّك (حتى +5).",
"👥 ᥡ᥆ᥙꭇ ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ𐑈:": "👥 دعواتك الناجحة:",
"🎁 ᥡ᥆ᥙꭇ ᥴᥙꭇꭇᥱᥒ𝗍 ᑲ᥆ᥒᥙ𐑈:": "🎁 مكافأتك الحالية:",
"🔗 ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ:": "🔗 رابطك:",
"📤 ᥉һᥲꭇᥱ 𝗍һᥱ ᥣ𝗂ᥒƙ": "📤 مشاركة الرابط",
"᥉ᥱꭇ᥎𝗂ᥴᥱ ᥉𝗍ᥲ𝗍ᥙ𐑈": "حالة الخدمة",
"🤖 mᥲ𝗂ᥒ ᑲ᥆𝗍:": "🤖 البوت الرئيسي:",
"📦 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᑲ᥆𝗍𐑈:": "📦 البوتات المنصّبة:",
"🟢 ᥆ᥒᥣ𝗂ᥒᥱ ᥒ᥆ᥕ:": "🟢 متصل الآن:",
"👥 ᥙ᥉ᥱꭇ𐑈:": "👥 المستخدمون:",
"⏱ ᥙρ𝗍𝗂mᥱ:": "⏱ مدة التشغيل:",
"💾 mᥱm᥆ꭇᥡ:": "💾 الذاكرة:",
"🔄 ꭇᥱ𝖿ꭇᥱ᥉һ": "🔄 تحديث",
"һ᥆ᥕ ժ᥆ 𝗂 𝗂ᥒ᥉𝗍ᥲᥣᥣ mᥡ ᑲ᥆𝗍?": "كيف أنصّب بوتي؟",
"𝟏️⃣ ρꭇᥱ᥉𐑈 “🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍”": "1️⃣ اضغط “🚀 تنصيب بوت جديد”",
"𝟐️⃣ ᥉ᥱᥒժ ᥡ᥆ᥙꭇ ᥒᥙmᑲᥱꭇ ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ": "2️⃣ أرسل رقمك مع رمز الدولة",
"𝟑️⃣ ᥴ᥆ρᥡ 𝗍һᥱ ᥴ᥆ժᥱ 𝗂 ᥉ᥱᥒժ ᥡ᥆ᥙ": "3️⃣ انسخ الكود الذي أرسله لك",
"𝟒️⃣ ᥕһᥲ𝗍᥉ᥲρρ ← ᥣ𝗂ᥒƙᥱժ ժᥱ᥎𝗂ᥴᥱ𐑈 ← ᥣ𝗂ᥒƙ ᥲ ժᥱ᥎𝗂ᥴᥱ ← ᥣ𝗂ᥒƙ ᥕ𝗂𝗍һ ρһ᥆ᥒᥱ ᥒᥙmᑲᥱꭇ ← ᥱᥒ𝗍ᥱꭇ 𝗍һᥱ ᥴ᥆ժᥱ": "4️⃣ واتساب ← الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف ← أدخل الكود",
"𝟓️⃣ ᥲ𝖿𝗍ᥱꭇ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥡ᥆ᥙꭇ ᑲ᥆𝗍 ꭇᥙᥒ𐑈 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴᥲᥣᥣᥡ 🟢": "5️⃣ بعد الربط يعمل بوتك تلقائيا 🟢",
"ᥴ᥆mmᥲᥒժ𐑈:": "الأوامر:",
"/start mᥱᥒᥙ · /new 𝗂ᥒ᥉𝗍ᥲᥣᥣ · /bots mᥡ ᑲ᥆𝗍𐑈 · /ref 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈 · /id mᥡ 𝗂ժ · /cancel ᥴᥲᥒᥴᥱᥣ": "/start القائمة · /new تنصيب · /bots بوتاتي · /ref دعوة الأصدقاء · /id معرّفي · /cancel إلغاء · /lang اللغة",
"🚀 ᥉𝗍ᥲꭇ𝗍 𝗂ᥒ᥉𝗍ᥲᥣᥣ𝗂ᥒ𝗀": "🚀 ابدأ التنصيب",
"ᥡ᥆ᥙ ᥲꭇᥱ ᑲᥲᥒᥒᥱժ": "أنت محظور",
"ᥡ᥆ᥙ ᥕᥱꭇᥱ ᑲᥣ᥆ᥴƙᥱժ 𝖿ꭇ᥆m ᥙ᥉𝗂ᥒ𝗀 𝗍һ𝗂𐑈 ᥉ᥱꭇ᥎𝗂ᥴᥱ. ᥴ᥆ᥒ𝗍ᥲᥴ𝗍 𝗍һᥱ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ 𝗂𝖿 𝗍һ𝗂𐑈 𝗂𐑈 ᥲ m𝗂᥉𝗍ᥲƙᥱ.": "تم منعك من استخدام هذه الخدمة. تواصل مع المطور إذا كان هذا خطأ.",
"🆔 ᥡ᥆ᥙꭇ 𝗂ժ:": "🆔 معرّفك:",
"📢 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝗍᥆ 𝗍һᥱ ᥴһᥲᥒᥒᥱᥣ 𝖿𝗂ꭇ᥉𝗍": "📢 اشترك في القناة أولا",
"❌ ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆𝗍 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱժ ᥡᥱ𝗍": "❌ لم تشترك بعد",
"✅ ᥎ᥱꭇ𝗂𝖿𝗂ᥱժ": "✅ تم التحقق",
"⏳ ᥉ᥣ᥆ᥕ ժ᥆ᥕᥒ ᥲ ᥣ𝗂𝗍𝗍ᥣᥱ": "⏳ تمهّل قليلا",
", or invite friends, or request a VIP upgrade for a bigger limit": "، أو ادعُ أصدقاءك، أو اطلب ترقية VIP لحد أكبر"
}
const EN = {
"أهلا": "ᥕᥱᥣᥴ᥆mᥱ",
"القائمة الرئيسية": "mᥲ𝗂ᥒ mᥱᥒᥙ",
"/start mᥱᥒᥙ · /new 𝗂ᥒ᥉𝗍ᥲᥣᥣ · /bots mᥡ ᑲ᥆𝗍𐑈 · /ref 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈 · /id mᥡ 𝗂ժ · /cancel ᥴᥲᥒᥴᥱᥣ": "/start mᥱᥒᥙ · /new 𝗂ᥒ᥉𝗍ᥲᥣᥣ · /bots mᥡ ᑲ᥆𝗍𐑈 · /ref 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈 · /id mᥡ 𝗂ժ · /cancel ᥴᥲᥒᥴᥱᥣ · /lang language"
}
const compile = (d) => { const ks = Object.keys(d).sort((a, b) => b.length - a.length); return { d, re: new RegExp(ks.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') } }
const C = { ar: compile(AR), en: compile(EN) }
/** يترجم النص الناتج: يستبدل الأجزاء الثابتة فقط (الأرقام والأسماء تبقى كما هي) */
function tr(text, lang) {
  const c = C[lang]; if (!c || typeof text !== 'string' || !text) return text
  return text.replace(c.re, (m) => c.d[m])
}
function trKb(kb, lang) {
  if (!kb || !C[lang]) return kb
  return kb.map((row) => row.map((b) => (b && b.text ? { ...b, text: tr(b.text, lang) } : b)))
}
const langOf = (id) => { try { return DB.user(id)?.lang || '' } catch { return '' } }
const set = (id, lang) => { const u = DB.user(id); if (u && (lang === 'en' || lang === 'ar')) { u.lang = lang; DB.save() } }
return { tr, trKb, langOf, set }
})()

/* ════════ lib/ui.js ════════ */
const UI = (() => {
/** أدوات الواجهة: أزرار ملونة، شاشات بصور، تنسيقات */
const { cfg } = CFG

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/* ─── الأزرار: style = primary (أزرق) | success (أخضر) | danger (أحمر) ─── */
const GLYPH = { '🏠': '◆', '🔙': '‹', '📢': '◈', '✅': '✓', '🚀': '➤', '📱': '▣', '👤': '◉', '🎁': '❖', '📊': '▤', '❓': '?', '🌐': '◎', '👑': '♛', '💬': '✉', '❌': '✕', '💎': '◇', '🛠': '⌬', '⛔': '✕', '🟢': '●', '🔴': '○', '⏸': 'Ⅱ', '🤖': '▦', '⚙️': '⌬', '🔄': '↻', '🗑': '✕', '➕': '＋', '⬅️': '‹', '➡️': '›' }
const glyphize = (t) => String(t).replace(/\uFE0F/g, '').replace(/\p{Extended_Pictographic}/gu, (m) => GLYPH[m] || '◆')
const mk = (o, style) => (style ? { ...o, style } : o)
const B = {
  cb: (text, data, style) => mk({ text, callback_data: data }, style),
  url: (text, url, style) => mk({ text, url }, style),
  copy: (text, code, style) => mk({ text, copy_text: { text: String(code) } }, style),
}
const homeRow = [B.cb('🏠 mᥲ𝗂ᥒ mᥱᥒᥙ', 'home', 'primary')]
const backRow = (to, label = '🔙 ᑲᥲᥴƙ') => [B.cb(label, to)]

/* ─── تنسيقات ─── */
const num = (n) => String(n)
/** يستخرج الأرقام فقط من أي نص: يحذف + والمسافات والشرطات والأقواس والحروف، ويحوّل الأرقام العربية/الفارسية، ويحذف 00 من البداية */
const cleanNumber = (s) => String(s ?? '')
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/\D/g, '')
  .replace(/^00/, '')
function ago(ms) {
  const s = Math.max(0, Math.floor((Date.now() - ms) / 1000))
  if (s < 60) return 'ᥒ᥆ᥕ'
  const m = Math.floor(s / 60); if (m < 60) return `${m} m`
  const h = Math.floor(m / 60); if (h < 24) return `${h} һ`
  return `${Math.floor(h / 24)} ժ`
}
function dur(ms) {
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60)
  return [d && `${d}ժ`, h && `${h}һ`, `${m}m`].filter(Boolean).join(' ')
}
const dateStr = (t) => new Date(t).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Africa/Cairo' })
const timeStr = (t) => new Date(t).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })
const userLink = (u) => (u.username ? `@${esc(u.username)}` : `<a href="tg://user?id=${u.id}">${esc(u.name)}</a>`)
const bar = (v, max, n = 10) => { const f = max ? Math.min(n, Math.round((v / max) * n)) : 0; return '▰'.repeat(f) + '▱'.repeat(n - f) }
/** الحد = (الحد المخصص أو حد الباقة) + مكافأة الدعوات */
const limitOf = (u, dev) => (dev ? Infinity : (u?.limit ?? (u?.vip ? cfg().vipLimit : cfg().defaultLimit)) + (u?.refBonus || 0))
const planOf = (u, dev) => (dev ? '👑 ժᥱ᥎ᥱᥣ᥆ρᥱꭇ' : u?.vip ? '💎 VIP' : '🆓 𝖿ꭇᥱᥱ')

/* ─── الصور: رابط (IMAGE_URLS) وإلا ملف من مجلد telegram_images ثم تُخزَّن file_id ─── */
const EXTS = ['jpg', 'jpeg', 'png', 'webp']
const fileCache = new Map() // name -> { path, mtime, size, buf }
function localFile(name) {
  const dir = cfg().imagesDir
  for (const ext of EXTS) {
    const p = path.join(dir, `${name}.${ext}`)
    try {
      const st = fs.statSync(p)
      if (!st.isFile() || st.size === 0 || st.size > 9_500_000) continue
      const c = fileCache.get(name)
      if (c && c.path === p && c.mtime === st.mtimeMs && c.size === st.size) return c
      const rec = { path: p, mtime: st.mtimeMs, size: st.size, buf: fs.readFileSync(p), ext }
      fileCache.set(name, rec); return rec
    } catch { /* غير موجود */ }
  }
  return null
}
function imgSource(name) {
  const url = cfg().images?.[name]
  if (url) return url
  const f = localFile(name)
  return f ? { file: f.buf, name: `${name}.${f.ext}` } : null
}
const hasImg = (name) => !!name && !!imgSource(name)
function imgKey(name) {
  const url = cfg().images?.[name]; if (url) return `${name}:${url}`
  const f = localFile(name); return f ? `${name}:${f.mtime | 0}:${f.size}` : null
}

async function photoParams(name) {
  const key = imgKey(name)
  const id = key && DB.get().fileIds[key]
  return { key, id }
}
function rememberFileId(key, msg) {
  const p = msg?.photo?.at?.(-1)
  if (key && p?.file_id) { DB.get().fileIds[key] = p.file_id; DB.save() }
}

/**
 * يعرض شاشة: يعدّل الرسالة الحالية إن أمكن وإلا يرسل جديدة.
 * ctx = { tg, chatId, msg? }  — msg = { message_id, photo } للتعديل
 * يرجع { message_id, photo }
 */
async function screen(ctx, { img, text, kb, raw }) {
  const { tg, chatId } = ctx
  if (!raw) { const lg = I18N.langOf(chatId); if (lg) { text = I18N.tr(text, lg); kb = I18N.trKb(kb, lg) } }
  const markup = { inline_keyboard: kb || [] }
  let useImg = img && hasImg(img) && text.length <= 1024
  if (img && !useImg && text.length > 1024) text = text.slice(0, 4000)

  const sendNew = async () => {
    if (useImg) {
      const { key, id } = await photoParams(img)
      const base = { chat_id: chatId, caption: text, parse_mode: 'HTML', reply_markup: markup }
      try {
        const m = await tg.call('sendPhoto', { ...base, photo: id || imgSource(img) })
        if (!id) rememberFileId(key, m)
        return { message_id: m.message_id, photo: true }
      } catch (e) {
        if (id) { delete DB.get().fileIds[key]; const m = await tg.call('sendPhoto', { ...base, photo: imgSource(img) }); rememberFileId(key, m); return { message_id: m.message_id, photo: true } }
        throw e
      }
    }
    const m = await tg.call('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', reply_markup: markup, link_preview_options: { is_disabled: true } })
    return { message_id: m.message_id, photo: false }
  }

  const cur = ctx.msg
  if (!cur) return sendNew()
  try {
    if (useImg && cur.photo) {
      const { key, id } = await photoParams(img)
      const src = id ? null : imgSource(img)
      const media = { type: 'photo', media: id || (typeof src === 'string' ? src : 'attach://f'), caption: text, parse_mode: 'HTML' }
      const params = { chat_id: chatId, message_id: cur.message_id, media, reply_markup: markup }
      if (src && typeof src !== 'string') params.f = src
      const r = await tg.call('editMessageMedia', params)
      if (!id) rememberFileId(key, r)
      return { message_id: cur.message_id, photo: true }
    }
    if (!useImg && !cur.photo) {
      await tg.call('editMessageText', { chat_id: chatId, message_id: cur.message_id, text, parse_mode: 'HTML', reply_markup: markup, link_preview_options: { is_disabled: true } })
      return { message_id: cur.message_id, photo: false }
    }
  } catch (e) {
    if (/not modified/i.test(e.description || '')) return { message_id: cur.message_id, photo: cur.photo }
    // يسقط إلى حذف + إرسال جديد
  }
  await tg.call('deleteMessage', { chat_id: chatId, message_id: cur.message_id }).catch(() => {})
  return sendNew()
}

const toast = (tg, q, text, alert = false) => tg.call('answerCallbackQuery', { callback_query_id: q.id, text: I18N.tr(text, I18N.langOf(q.from?.id)), show_alert: alert }).catch(() => {})
const say = (tg, chatId, text, kb) => tg.call('sendMessage', { chat_id: chatId, text: I18N.tr(text, I18N.langOf(chatId)), parse_mode: 'HTML', reply_markup: kb ? { inline_keyboard: I18N.trKb(kb, I18N.langOf(chatId)) } : undefined, link_preview_options: { is_disabled: true } })

return { esc, B, homeRow, backRow, num, cleanNumber, ago, dur, dateStr, timeStr, userLink, bar, limitOf, planOf, imgSource, hasImg, screen, toast, say }
})()

/* ════════ handlers/user.js ════════ */
const U = (() => {
/** شاشات ومعالجات المستخدم العادي */
const { app, setState, getState, clearState } = APP
const { B, esc, screen, say, toast, homeRow, backRow, bar, num, cleanNumber, ago, dur, dateStr, userLink, limitOf, planOf } = UI
const { cfg, isDev } = CFG

const botEmoji = (n) => (app.wa.isOnline(n) ? '🟢' : app.wa.isStopped(n) ? '⏸' : '🔴')
const botStatus = (n) => (app.wa.isOnline(n) ? '🟢 ᥆ᥒᥣ𝗂ᥒᥱ' : app.wa.isStopped(n) ? '⏸ ᥉𝗍᥆ρρᥱժ' : '🔴 ᥆𝖿𝖿ᥣ𝗂ᥒᥱ')
const PER = 6

/* ───────── الاشتراك الإجباري ───────── */
/** قنوات الإعدادات (المفروضة دائما) + القنوات التي أضافها المطور من اللوحة */
const channels = () => [...new Set([...cfg().forceSub, ...(DB.get().settings.channels || [])])]
const subCache = new Map()   // uid -> { t, miss }  (كاش ٦٠ ثانية لتخفيف الطلبات)
const warned = new Set()
async function missingSub(uid, force = false) {
  if (!DB.setting('forceSub') || isDev(uid)) return []
  const c = subCache.get(String(uid))
  if (!force && c && Date.now() - c.t < 60_000) return c.miss
  const miss = []
  for (const ch of channels()) {
    try {
      const m = await app.tg.call('getChatMember', { chat_id: ch, user_id: uid })
      if (!['creator', 'administrator', 'member', 'restricted'].includes(m.status)) miss.push(ch)
    } catch {
      // البوت ليس مشرفا في القناة → لا نمنع المستخدم، لكن نسجل تحذيرا للمطور مرة واحدة
      if (!warned.has(ch)) { warned.add(ch); DB.log('sub', `⚠️ ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 ᥴһᥱᥴƙ ${ch}: mᥲƙᥱ ᥉ᥙꭇᥱ 𝗍һᥱ ᑲ᥆𝗍 𝗂𐑈 ᥲᥒ ᥲժm𝗂ᥒ 𝗍һᥱꭇᥱ`) }
    }
  }
  subCache.set(String(uid), { t: Date.now(), miss })
  return miss
}
async function subGate(ctx, force = false) {
  const miss = await missingSub(ctx.uid, force)
  if (!miss.length) return false
  await screen(ctx, {
    img: 'subscribe',
    text: `📢 <b>᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝖿𝗂ꭇ᥉𝗍</b>\n\n𝗍᥆ ᥙ᥉ᥱ 𝗍һᥱ ᥉ᥱꭇ᥎𝗂ᥴᥱ, ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝗍᥆ 𝗍һᥱ 𝖿᥆ᥣᥣ᥆ᥕ𝗂ᥒ𝗀 ᥴһᥲᥒᥒᥱᥣ𐑈 𝗍һᥱᥒ ρꭇᥱ᥉𐑈 “᥎ᥱꭇ𝗂𝖿ᥡ”.`,
    kb: [...miss.map((c) => [B.url(`📢 ${c}`, `https://t.me/${String(c).replace(/^@/, '')}`, 'primary')]), [B.cb('✅ 𝗂 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱժ', 'chk', 'success')]],
  })
  return true
}

/* ───────── الرئيسية ───────── */
async function home(ctx, first = false) {
  const c = cfg(), dev = isDev(ctx.uid), mine = DB.userBots(ctx.uid)
  const online = mine.filter((b) => app.wa.isOnline(b.number)).length
  const row = (k, v) => `${k}  ┃  <b>${v}</b>`
  const text =
    `${first ? `<b>أهلا ${esc(ctx.user.name)}</b>` : `<b>${esc(c.brand)} ┃ لوحة التحكم</b>`}\n\n` +
    `${[
      row('ᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈', num(mine.length)),
      row('ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ ᥒ᥆ᥕ', num(online)),
      row('ρᥣᥲᥒ', planOf(ctx.user, dev)),
      row('᥉ᥱꭇ᥎𝗂ᥴᥱ', '24/7'),
    ].join('\n')}\n` +
    `𝗂 ᥲm 𝗍һᥱ <b>${esc(c.brand)}</b> ᑲ᥆𝗍, 𝗂 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥡ᥆ᥙꭇ ᥆ᥕᥒ ᥕһᥲ𝗍᥉ᥲρρ ᑲ᥆𝗍 𝗂ᥒ ᥲ m𝗂ᥒᥙ𝗍ᥱ.`
  const kb = [
    [B.cb('🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍', 'inst', 'success')],
    [B.cb('📱 mᥡ ᑲ᥆𝗍𐑈', 'bots:0', 'primary'), B.cb('👤 mᥡ ᥲᥴᥴ᥆ᥙᥒ𝗍', 'acc', 'primary')],
    [B.cb('🎁 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈', 'ref', 'success'), B.cb('📊 ᥉ᥱꭇ᥎𝗂ᥴᥱ ᥉𝗍ᥲ𝗍ᥙ𐑈', 'stat')],
    [B.cb('❓ һᥱᥣρ', 'help', 'primary')],
  ]
  const links = []
  if (c.siteUrl) links.push(B.url('🌐 ᥕᥱᑲ᥉𝗂𝗍ᥱ', c.siteUrl))
  if (c.channel) links.push(B.url('📢 ᥴһᥲᥒᥒᥱᥣ', c.channel))
  if (c.devUsername) links.push(B.url('💬 ժᥱ᥎ᥱᥣ᥆ρᥱꭇ', `https://t.me/${c.devUsername.replace(/^@/, '')}`))
  if (links.length) kb.push(links)
  kb.push([B.cb('🌐 English / العربية', 'lang')])
  if (dev) kb.push([B.cb('👑 ᥴ᥆ᥒ𝗍ꭇ᥆ᥣ ρᥲᥒᥱᥣ', 'd', 'danger')])
  return screen(ctx, { img: first ? 'welcome' : 'menu', text, kb })
}

/* ───────── التنصيب ───────── */
async function canInstall(ctx) {
  const dev = isDev(ctx.uid)
  if (!dev && DB.setting('maintenance')) {
    await screen(ctx, { img: 'maintenance', text: '🛠 <b>𝗍һᥱ ᥉ᥱꭇ᥎𝗂ᥴᥱ 𝗂𐑈 ᥙᥒժᥱꭇ mᥲ𝗂ᥒ𝗍ᥱᥒᥲᥒᥴᥱ</b>\n\nᥕᥱ ᥲꭇᥱ ᥕ᥆ꭇƙ𝗂ᥒ𝗀 ᥆ᥒ 𝗂mρꭇ᥆᥎ᥱmᥱᥒ𝗍𐑈, ᥴ᥆mᥱ ᑲᥲᥴƙ ᥉һ᥆ꭇ𝗍ᥣᥡ.', kb: [homeRow] }); return false
  }
  if (!dev && !DB.setting('installs')) {
    await screen(ctx, { img: 'maintenance', text: '⛔ <b>𝗂ᥒ᥉𝗍ᥲᥣᥣ𝗂ᥒ𝗀 𝗂𐑈 𝗍ᥱmρ᥆ꭇᥲꭇ𝗂ᥣᥡ ᥉𝗍᥆ρρᥱժ</b>\n\n𝗍һᥱ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥉𝗍᥆ρρᥱժ 𝗂ᥒ᥉𝗍ᥲᥣᥣ𐑈 𝖿᥆ꭇ ᥒ᥆ᥕ.', kb: [homeRow] }); return false
  }
  const lim = limitOf(ctx.user, dev), have = DB.userBots(ctx.uid).length + [...app.pending.values()].filter((p) => p.uid === ctx.uid).length
  if (have >= lim) {
    const c = cfg()
    await screen(ctx, {
      img: 'limit',
      text: `📦 <b>ᥡ᥆ᥙ ꭇᥱᥲᥴһᥱժ 𝗍һᥱ ᥣ𝗂m𝗂𝗍</b>\n\nᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈: <b>${num(have)} / ${num(lim)}</b>\n${bar(have, lim)}\n\nժᥱᥣᥱ𝗍ᥱ ᥲ ᑲ᥆𝗍 𝗍᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲᥒ᥆𝗍һᥱꭇ${ctx.user.vip ? '' : ', or invite friends, or request a VIP upgrade for a bigger limit'}.`,
      kb: [[B.cb('📱 mᥡ ᑲ᥆𝗍𐑈', 'bots:0', 'primary'), B.cb('🎁 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈', 'ref', 'success')], ...(c.devUsername && !ctx.user.vip ? [[B.url('💎 ꭇᥱ𝗊ᥙᥱ᥉𝗍 ᥎𝗂ρ', `https://t.me/${c.devUsername.replace(/^@/, '')}`, 'success')]] : []), homeRow],
    }); return false
  }
  if (!CL.hasRoom()) {
    await screen(ctx, { img: 'limit', text: '🚫 <b>𝗍һᥱ ᥉ᥱꭇ᥎ᥱꭇ 𝗂𐑈 𝖿ᥙᥣᥣ</b>\n\n𝗍һᥱ mᥲx𝗂mᥙm ᥒᥙmᑲᥱꭇ ᥆𝖿 ᑲ᥆𝗍𐑈 ᥕᥲ𐑈 ꭇᥱᥲᥴһᥱժ.', kb: [homeRow] }); return false
  }
  return true
}

async function beginInstall(ctx) {
  if (await subGate(ctx)) return
  if (!(await canInstall(ctx))) return
  const m = await screen(ctx, {
    img: 'create',
    text: `🚀 <b>𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍</b>\n\n᥉ᥱᥒժ 𝗍һᥱ <b>ᥕһᥲ𝗍᥉ᥲρρ ᥒᥙmᑲᥱꭇ</b> ᥡ᥆ᥙ ᥕᥲᥒ𝗍 𝗍᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗍һᥱ ᑲ᥆𝗍 ᥆ᥒ, ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ.\nᥕꭇ𝗂𝗍ᥱ 𝗂𝗍 𝗂ᥒ ᥲᥒᥡ 𝖿᥆ꭇmᥲ𝗍 (ᥕ𝗂𝗍һ + ᥆ꭇ ᥉ρᥲᥴᥱ𐑈 ᥆ꭇ ժᥲ᥉һᥱ𐑈) ᥲᥒժ 𝗂 ᥕ𝗂ᥣᥣ ᥴᥣᥱᥲᥒ 𝗂𝗍 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴᥲᥣᥣᥡ ✨\n\nᥱxᥲmρᥣᥱ: <code>𝟐𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗𝟎</code>`,
    kb: [[B.cb('❌ ᥴᥲᥒᥴᥱᥣ', 'cancel', 'danger')]],
  })
  setState(ctx.uid, { t: 'num', msg: m })
}

async function onNumber(ctx, text) {
  const st = getState(ctx.uid)
  const _norm = normalizePhone(text)   // نفس دالة التنضيف بتاعة البوت
  if (!_norm.ok) {
    await say(app.tg, ctx.chatId, '⚠️ 𝗂ᥒ᥎ᥲᥣ𝗂ժ ᥒᥙmᑲᥱꭇ. ᥕꭇ𝗂𝗍ᥱ 𝗍һᥱ 𝖿ᥙᥣᥣ ᥒᥙmᑲᥱꭇ ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ, ᥣ𝗂ƙᥱ <code>𝟐𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗𝟎</code>\n(ᥡ᥆ᥙ ᥴᥲᥒ ᥕꭇ𝗂𝗍ᥱ 𝗂𝗍 𝗂ᥒ ᥲᥒᥡ 𝖿᥆ꭇmᥲ𝗍, ᥣ𝗂ƙᥱ <code>+𝟐𝟎 𝟏𝟐𝟑-𝟒𝟓𝟔-𝟕𝟖𝟗𝟎</code> ᥲᥒժ 𝗂 ᥕ𝗂ᥣᥣ ᥴᥣᥱᥲᥒ 𝗂𝗍 𝖿᥆ꭇ ᥡ᥆ᥙ)')
    return
  }
  const number = _norm.number
  const ex = DB.botByNumber(number)
  if (ex && ex.owner !== ctx.uid) { await say(app.tg, ctx.chatId, '⛔ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᑲᥡ ᥲᥒ᥆𝗍һᥱꭇ ᥙ᥉ᥱꭇ.'); return }
  if (ex) { await say(app.tg, ctx.chatId, '✅ 𝗍һ𝗂𐑈 ᥒᥙmᑲᥱꭇ 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ 𝖿᥆ꭇ ᥡ᥆ᥙ. mᥲᥒᥲ𝗀ᥱ 𝗂𝗍 𝖿ꭇ᥆m “mᥡ ᑲ᥆𝗍𐑈”.'); clearState(ctx.uid); return }
  clearState(ctx.uid)
  await runInstall({ ...ctx, msg: st?.msg }, number)
}

async function runInstall(ctx, number) {
  const m = await screen(ctx, { img: 'wait', text: `⏳ <b>ᥴꭇᥱᥲ𝗍𝗂ᥒ𝗀 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ…</b>\n\n📞 <code>+${number}</code>\nmᥲᥡ 𝗍ᥲƙᥱ ᥙρ 𝗍᥆ ᥲ m𝗂ᥒᥙ𝗍ᥱ.`, kb: [[B.cb('❌ ᥴᥲᥒᥴᥱᥣ', 'cancel', 'danger')]] })
  app.pending.set(number, { uid: ctx.uid, chatId: ctx.chatId, msg: m })
  try {
    const job = await app.wa.startInstall(number, 'tg:' + ctx.uid)
    if (job.state === 'failed') return showFail(number, job.error)
    if (job.state === 'linked') return showSuccess(number, job.name)
    const p = app.pending.get(number); if (!p) return
    await showCode(p, number, job.code)
  } catch (e) { await showFail(number, e.message) }
}

async function showCode(p, number, code) {
  p.msg = await screen({ tg: app.tg, chatId: p.chatId, msg: p.msg }, {
    img: 'code',
    text:
      `🔑 <b>ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥴ᥆ժᥱ</b>\n\n📞 <code>+${number}</code>\n\n<b><code>${esc(code)}</code></b>\n\n` +
      `𝟏️⃣ ᥆ρᥱᥒ ᥕһᥲ𝗍᥉ᥲρρ ← ⋮ ← <b>ᥣ𝗂ᥒƙᥱժ ժᥱ᥎𝗂ᥴᥱ𐑈</b>\n𝟐️⃣ <b>ᥣ𝗂ᥒƙ ᥲ ժᥱ᥎𝗂ᥴᥱ</b> ← <b>ᥣ𝗂ᥒƙ ᥕ𝗂𝗍һ ρһ᥆ᥒᥱ ᥒᥙmᑲᥱꭇ 𝗂ᥒ᥉𝗍ᥱᥲժ</b>\n𝟑️⃣ ᥱᥒ𝗍ᥱꭇ 𝗍һᥱ ᥴ᥆ժᥱ ᥲᑲ᥆᥎ᥱ\n\n⏱ ᥎ᥲᥣ𝗂ժ 𝖿᥆ꭇ ᥲᑲ᥆ᥙ𝗍 𝗍ᥕ᥆ m𝗂ᥒᥙ𝗍ᥱ𐑈 — 𝗂 ᥕ𝗂ᥣᥣ 𝗍ᥱᥣᥣ ᥡ᥆ᥙ ᥲ𐑈 ᥉᥆᥆ᥒ ᥲ𐑈 𝗍һᥱ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 𝗂𐑈 ժ᥆ᥒᥱ ✅`,
    kb: [[B.copy('📋 ᥴ᥆ρᥡ 𝗍һᥱ ᥴ᥆ժᥱ', code, 'primary')], [B.cb('🔄 ᥒᥱᥕ ᥴ᥆ժᥱ', `new:${number}`, 'success'), B.cb('❌ ᥴᥲᥒᥴᥱᥣ', 'cancel', 'danger')]],
  })
}
async function showFail(number, error) {
  const p = app.pending.get(number); app.pending.delete(number)
  if (!p) return
  await screen({ tg: app.tg, chatId: p.chatId, msg: p.msg }, {
    img: 'fail', text: `❌ <b>ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 𝖿𝗂ᥒ𝗂᥉һ 𝗍һᥱ 𝗂ᥒ᥉𝗍ᥲᥣᥣ</b>\n\n${esc(error || 'An unexpected error occurred.')}`,
    kb: [[B.cb('🔄 𝗍ꭇᥡ ᥲ𝗀ᥲ𝗂ᥒ', 'inst', 'success')], homeRow],
  })
}
async function showSuccess(number, name) {
  const p = app.pending.get(number); app.pending.delete(number)
  if (!p) return
  DB.get().bots[number] = { number, owner: p.uid, label: name || number, created: Date.now(), startedAt: Date.now() }
  DB.get().stats.installs++; DB.log('install', `𝗂ᥒ᥉𝗍ᥲᥣᥣ +${number} 𝖿᥆ꭇ ᥙ᥉ᥱꭇ ${p.uid}`); DB.save()

  // مكافأة الدعوة: تُحتسب عند أول تنصيب ناجح للمدعو
  const ow = DB.user(p.uid)
  if (ow?.ref && !ow.refPaid) {
    ow.refPaid = true
    const r = DB.user(ow.ref)
    if (r) {
      r.refCount = (r.refCount || 0) + 1
      if ((r.refBonus || 0) < 5) {
        r.refBonus = (r.refBonus || 0) + 1
        say(app.tg, r.id, '🎁 <b>ᥡ᥆ᥙꭇ 𝖿ꭇ𝗂ᥱᥒժ 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥲ ᑲ᥆𝗍 𝗍һꭇ᥆ᥙ𝗀һ ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ!</b>\nᥡ᥆ᥙꭇ ᑲ᥆𝗍𐑈 ᥣ𝗂m𝗂𝗍 𝗂ᥒᥴꭇᥱᥲ᥉ᥱժ ᑲᥡ +𝟏').catch(() => {})
      }
      DB.log('ref', `᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ: ${r.id} ← ${p.uid}`)
    }
    DB.save()
  }

  await screen({ tg: app.tg, chatId: p.chatId, msg: p.msg }, {
    img: 'success',
    text: `🎉 <b>𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣᥣᥡ!</b>\n\n📞 <code>+${number}</code>${ᥒᥲmᥱ ? `\n👤 ${esc(name)}` : ''}\n\nᥡ᥆ᥙꭇ ᑲ᥆𝗍 𝗂𐑈 ꭇᥙᥒᥒ𝗂ᥒ𝗀 ᥒ᥆ᥕ 🟢\n᥉ᥱᥒժ <code>.قائمة</code> 𝗂ᥒ ᥲᥒᥡ ᥴһᥲ𝗍 𝗍᥆ ᥉ᥱᥱ 𝗍һᥱ ᥴ᥆mmᥲᥒժ𐑈.`,
    kb: [[B.cb('⚙️ mᥲᥒᥲ𝗀ᥱ 𝗍һᥱ ᑲ᥆𝗍', `bot:${number}`, 'success')], [B.cb('📱 mᥡ ᑲ᥆𝗍𐑈', 'bots:0', 'primary'), B.cb('🏠 һ᥆mᥱ', 'home')]],
  })
  // إشعار المطورين
  if (DB.setting('notifyDev')) {
    const u = DB.user(p.uid)
    for (const d of cfg().developers) if (d !== p.uid) await say(app.tg, d, `🔔 <b>ᥒᥱᥕ 𝗂ᥒ᥉𝗍ᥲᥣᥣ</b>\n👤 ${userLink(u)} (<code>${u.id}</code>)\n📞 <code>+${number}</code>`).catch(() => {})
  }
}

/** أحداث النواة */
function wireEvents() {
  const ev = app.wa.installEvents
  ev.on('linked', ({ number, name }) => showSuccess(number, name).catch(() => {}))
  ev.on('failed', ({ number, error }) => showFail(number, error).catch(() => {}))
  ev.on('online', ({ number }) => { const b = DB.botByNumber(number); if (b) { b.startedAt = Date.now(); DB.save() } })
  ev.on('loggedout', ({ number }) => {
    const b = DB.botByNumber(number); if (!b) return
    delete DB.get().bots[number]; DB.log('logout', `ᥣ᥆𝗀᥆ᥙ𝗍 +${number}`); DB.save()
    say(app.tg, b.owner, `⚠️ <b>ᥡ᥆ᥙꭇ ᑲ᥆𝗍 ᥕᥲ𐑈 ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍</b>\n📞 <code>+${number}</code>\n\n𝗂𝗍 ᥕᥲ𐑈 ꭇᥱm᥆᥎ᥱժ 𝖿ꭇ᥆m ᥡ᥆ᥙꭇ ᥲᥴᥴ᥆ᥙᥒ𝗍. ᥡ᥆ᥙ ᥴᥲᥒ 𝗂ᥒ᥉𝗍ᥲᥣᥣ 𝗂𝗍 ᥲ𝗀ᥲ𝗂ᥒ.`, [[B.cb('🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ𝗀ᥲ𝗂ᥒ', 'inst', 'success')]]).catch(() => {})
  })
}

async function cancelFlow(ctx) {
  clearState(ctx.uid)
  for (const [n, p] of app.pending) if (p.uid === ctx.uid) { app.wa.cancelInstall(n); app.pending.delete(n) }
  return home(ctx)
}
async function newCode(ctx, number) {
  const p = app.pending.get(number)
  if (!p || p.uid !== ctx.uid) return toast(app.tg, ctx.q, '𝗍һᥱ ᥆ρᥱꭇᥲ𝗍𝗂᥆ᥒ ᥱᥒժᥱժ, ᥉𝗍ᥲꭇ𝗍 ᥆᥎ᥱꭇ.', true)
  app.wa.cancelInstall(number); app.pending.delete(number)
  await runInstall(ctx, number)
}

/* ───────── بوتاتي ───────── */
async function myBots(ctx, page = 0) {
  const all = DB.userBots(ctx.uid).sort((a, b) => b.created - a.created)
  if (!all.length) return screen(ctx, { img: 'bots', text: '📱 <b>mᥡ ᑲ᥆𝗍𐑈</b>\n\nᥡ᥆ᥙ ժ᥆ ᥒ᥆𝗍 һᥲ᥎ᥱ ᥲᥒᥡ ᑲ᥆𝗍 ᥡᥱ𝗍.', kb: [[B.cb('🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍', 'inst', 'success')], homeRow] })
  const pages = Math.ceil(all.length / PER); page = Math.min(Math.max(0, page), pages - 1)
  const slice = all.slice(page * PER, page * PER + PER)
  const kb = slice.map((b) => [B.cb(`${botEmoji(b.number)}  ${b.label}  ·  +${b.number}`, `bot:${b.number}`, app.wa.isOnline(b.number) ? 'success' : undefined)])
  if (pages > 1) kb.push([B.cb('⬅️', `bots:${page - 1}`), B.cb(`${num(page + 1)} / ${num(pages)}`, 'noop'), B.cb('➡️', `bots:${page + 1}`)])
  kb.push([B.cb('➕ ᥒᥱᥕ 𝗂ᥒ᥉𝗍ᥲᥣᥣ', 'inst', 'success'), B.cb('🏠', 'home')])
  const lim = limitOf(ctx.user, isDev(ctx.uid))
  return screen(ctx, { img: 'bots', text: `📱 <b>mᥡ ᑲ᥆𝗍𐑈</b>  (${num(all.length)}${lim === Infinity ? '' : ' / ' + num(lim)})\n\n𝗍ᥲρ ᥲ ᑲ᥆𝗍 𝗍᥆ mᥲᥒᥲ𝗀ᥱ 𝗂𝗍.`, kb })
}

const canManage = (ctx, b) => b && (b.owner === ctx.uid || isDev(ctx.uid))
async function botPanel(ctx, number) {
  const b = DB.botByNumber(number)
  if (!canManage(ctx, b)) return toast(app.tg, ctx.q, '𝗍һᥱ ᑲ᥆𝗍 ժ᥆ᥱ𐑈 ᥒ᥆𝗍 ᥱx𝗂᥉𝗍 ᥆ꭇ ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  const on = app.wa.isOnline(number), stopped = app.wa.isStopped(number), own = b.owner === ctx.uid
  const owner = !own ? DB.user(b.owner) : null
  const text =
    `🤖 <b>${esc(b.label)}</b>\n\n📞 ᥒᥙmᑲᥱꭇ: <code>+${number}</code>\n📡 ᥉𝗍ᥲ𝗍ᥙ𐑈: ${botStatus(number)}\n` +
    (on && b.startedAt ? `⏱ ꭇᥙᥒᥒ𝗂ᥒ𝗀 ᥉𝗂ᥒᥴᥱ: ${dur(Date.now() - b.startedAt)}\n` : '') +
    `📅 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ: ${dateStr(b.created)}\n` + (owner ? `👤 ᥆ᥕᥒᥱꭇ: ${userLink(owner)} (<code>${owner.id}</code>)\n` : '')
  const back = own ? 'bots:0' : 'd_bots:0'
  return screen(ctx, {
    img: 'botpanel', text,
    kb: [
      [stopped || !on ? B.cb('▶️ ᥉𝗍ᥲꭇ𝗍', `br:${number}`, 'success') : B.cb('⏸ ᥉𝗍᥆ρ', `bs:${number}`, 'danger'), B.cb('🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍', `brs:${number}`, 'primary')],
      [B.cb('✏️ ꭇᥱᥒᥲmᥱ', `bren:${number}`), B.cb('🔑 ꭇᥱ-ρᥲ𝗂ꭇ', `blink:${number}`)],
      [B.cb('🗑 ժᥱᥣᥱ𝗍ᥱ ᑲ᥆𝗍', `bdel:${number}`, 'danger')],
      [B.cb('🔙 ᑲᥲᥴƙ', back), B.cb('🏠', 'home')],
    ],
  })
}
const rerenderLater = (ctx, number) => setTimeout(() => botPanel(ctx, number).catch(() => {}), 3000).unref?.()

async function botAction(ctx, act, number) {
  const b = DB.botByNumber(number)
  if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  if (act === 'bs') { await app.wa.stopBot(number); DB.log('bot', `᥉𝗍᥆ρ +${number} ᑲᥡ ${ctx.uid}`); await toast(app.tg, ctx.q, '⏸ ᥉𝗍᥆ρρᥱժ'); return botPanel(ctx, number) }
  if (act === 'br') {
    const r = app.wa.reviveBot(number)
    if (r === 'nocreds') return toast(app.tg, ctx.q, 'ᥒ᥆ ᥉ᥲ᥎ᥱժ ᥉ᥱ᥉᥉𝗂᥆ᥒ, ᥙ᥉ᥱ “ꭇᥱ-ρᥲ𝗂ꭇ”.', true)
    await toast(app.tg, ctx.q, r === 'busy' ? '⏳ ᥲᥣꭇᥱᥲժᥡ ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀' : '▶️ ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀…'); DB.log('bot', `᥉𝗍ᥲꭇ𝗍 +${number}`)
    await botPanel(ctx, number); return rerenderLater(ctx, number)
  }
  if (act === 'brs') {
    await app.wa.stopBot(number); await new Promise((r) => setTimeout(r, 800))
    const r = app.wa.reviveBot(number)
    await toast(app.tg, ctx.q, r === 'nocreds' ? 'ᥒ᥆ ᥉ᥲ᥎ᥱժ ᥉ᥱ᥉᥉𝗂᥆ᥒ.' : '🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀…'); DB.log('bot', `ꭇᥱ᥉𝗍ᥲꭇ𝗍 +${number}`)
    await botPanel(ctx, number); return rerenderLater(ctx, number)
  }
}
async function confirmDelete(ctx, number) {
  const b = DB.botByNumber(number); if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  return screen(ctx, { img: 'warn', text: `🗑 <b>ժᥱᥣᥱ𝗍ᥱ 𝗍һᥱ ᑲ᥆𝗍?</b>\n\n📞 <code>+${number}</code>  ${esc(b.label)}\n\n𝗂𝗍 ᥕ𝗂ᥣᥣ ᑲᥱ ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍 ᥆𝖿 ᥕһᥲ𝗍᥉ᥲρρ ᥲᥒժ 𝗂𝗍𐑈 ᥉ᥱ᥉᥉𝗂᥆ᥒ ժᥱᥣᥱ𝗍ᥱժ ρᥱꭇmᥲᥒᥱᥒ𝗍ᥣᥡ.`, kb: [[B.cb('✅ ᥡᥱ𐑈, ժᥱᥣᥱ𝗍ᥱ', `bdel!:${number}`, 'danger'), B.cb('↩️ ᥙᥒժ᥆', `bot:${number}`, 'success')]] })
}
async function doDelete(ctx, number) {
  const b = DB.botByNumber(number); if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  await app.wa.removeBot(number).catch(() => {}); delete DB.get().bots[number]; DB.log('bot', `ժᥱᥣᥱ𝗍ᥱ +${number} ᑲᥡ ${ctx.uid}`); DB.save()
  await toast(app.tg, ctx.q, '🗑 ժᥱᥣᥱ𝗍ᥱժ')
  return b.owner === ctx.uid ? myBots(ctx, 0) : D.botsList(ctx, 0)
}
async function askRename(ctx, number) {
  const b = DB.botByNumber(number); if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  const m = await screen(ctx, { img: 'botpanel', text: `✏️ <b>ꭇᥱᥒᥲmᥱ 𝗍һᥱ ᑲ᥆𝗍</b>\n\n᥉ᥱᥒժ 𝗍һᥱ ᥒᥱᥕ ᥒᥲmᥱ (ᥙρ 𝗍᥆ 𝟐𝟒 ᥴһᥲꭇᥲᥴ𝗍ᥱꭇ𐑈).`, kb: [[B.cb('↩️ ᥴᥲᥒᥴᥱᥣ', `bot:${number}`, 'danger')]] })
  setState(ctx.uid, { t: 'ren', number, msg: m })
}
async function onRename(ctx, text) {
  const st = getState(ctx.uid); clearState(ctx.uid)
  const b = DB.botByNumber(st.number); if (!canManage(ctx, b)) return
  const label = String(text || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24)
  if (!label) return say(app.tg, ctx.chatId, '⚠️ 𝗂ᥒ᥎ᥲᥣ𝗂ժ ᥒᥲmᥱ.')
  b.label = label; DB.save()
  return botPanel({ ...ctx, msg: st.msg }, st.number)
}
async function confirmRelink(ctx, number) {
  const b = DB.botByNumber(number); if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  return screen(ctx, { img: 'warn', text: `🔑 <b>ꭇᥱ-ρᥲ𝗂ꭇ 𝗍һᥱ ᑲ᥆𝗍?</b>\n\n📞 <code>+${number}</code>\n\n𝗍һᥱ ᥴᥙꭇꭇᥱᥒ𝗍 ᥉ᥱ᥉᥉𝗂᥆ᥒ ᥕ𝗂ᥣᥣ ᑲᥱ ᥣ᥆𝗀𝗀ᥱժ ᥆ᥙ𝗍, 𝗍һᥱᥒ ᥡ᥆ᥙ 𝗀ᥱ𝗍 ᥲ ᥒᥱᥕ ᥴ᥆ժᥱ 𝗍᥆ ρᥲ𝗂ꭇ 𝗂𝗍 𝖿ꭇ᥆m ᥉ᥴꭇᥲ𝗍ᥴһ.`, kb: [[B.cb('✅ ᥴ᥆ᥒ𝗍𝗂ᥒᥙᥱ', `blink!:${number}`, 'primary'), B.cb('↩️ ᥙᥒժ᥆', `bot:${number}`, 'success')]] })
}
async function doRelink(ctx, number) {
  const b = DB.botByNumber(number); if (!canManage(ctx, b)) return toast(app.tg, ctx.q, 'ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆ ρᥱꭇm𝗂᥉᥉𝗂᥆ᥒ.', true)
  await app.wa.removeBot(number).catch(() => {}); delete DB.get().bots[number]; DB.save()
  await runInstall({ ...ctx, uid: b.owner }, number)
}

/* ───────── حسابي / دعوات / حالة / مساعدة ───────── */
async function account(ctx) {
  const dev = isDev(ctx.uid), u = ctx.user, lim = limitOf(u, dev), have = DB.userBots(ctx.uid).length
  const c = cfg()
  return screen(ctx, {
    img: 'account',
    text: `👤 <b>mᥡ ᥲᥴᥴ᥆ᥙᥒ𝗍</b>\n\n🆔 𝗂ժ: <code>${u.id}</code>\n📛 ᥒᥲmᥱ: ${esc(u.name)}\n💳 ρᥣᥲᥒ: ${planOf(u, dev)}\n🤖 ᑲ᥆𝗍𐑈: <b>${num(have)}${lim === Infinity ? '' : ' / ' + num(lim)}</b>\n${lim === Infinity ? '' : bar(have, lim) + '\n'}🎁 𝗂ᥒ᥎𝗂𝗍ᥱ ᑲ᥆ᥒᥙ𐑈: +${num(u.refBonus || 0)}\n📅 ȷ᥆𝗂ᥒᥱժ: ${dateStr(u.joined)} `,
    kb: [...(c.devUsername && !u.vip && !dev ? [[B.url('💎 ᥙρ𝗀ꭇᥲժᥱ 𝗍᥆ ᥎𝗂ρ', `https://t.me/${c.devUsername.replace(/^@/, '')}`, 'success')]] : []), [B.cb('📱 mᥡ ᑲ᥆𝗍𐑈', 'bots:0', 'primary'), B.cb('🎁 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈', 'ref', 'success')], homeRow],
  })
}
async function referral(ctx) {
  const link = `https://t.me/${app.me.username}?start=ref_${ctx.uid}`
  return screen(ctx, {
    img: 'account',
    text: `🎁 <b>𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈</b>\n\nᥱ᥎ᥱꭇᥡ 𝖿ꭇ𝗂ᥱᥒժ ᥕһ᥆ 𝗂ᥒ᥉𝗍ᥲᥣᥣ𐑈 ᥲ ᑲ᥆𝗍 𝗍һꭇ᥆ᥙ𝗀һ ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ = <b>+𝟏</b> ᑲ᥆𝗍 ᥣ𝗂m𝗂𝗍 𝖿᥆ꭇ ᥡ᥆ᥙ (ᥙρ 𝗍᥆ +𝟓).\n\n👥 ᥡ᥆ᥙꭇ ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ𐑈: <b>${num(ctx.user.refCount || 0)}</b>\n🎁 ᥡ᥆ᥙꭇ ᥴᥙꭇꭇᥱᥒ𝗍 ᑲ᥆ᥒᥙ𐑈: <b>+${num(ctx.user.refBonus || 0)}</b>\n\n🔗 ᥡ᥆ᥙꭇ ᥣ𝗂ᥒƙ:\n<code>${link}</code> `,
    kb: [[B.url('📤 ᥉һᥲꭇᥱ 𝗍һᥱ ᥣ𝗂ᥒƙ', `https://t.me/share/url?url=${encodeURIComponent(link)}`, 'success')], homeRow],
  })
}
async function status(ctx) {
  const all = Object.values(DB.get().bots), on = all.filter((b) => app.wa.isOnline(b.number)).length
  const mem = Math.round(process.memoryUsage().rss / 1048576)
  return screen(ctx, {
    img: 'stats',
    text: `📊 <b>᥉ᥱꭇ᥎𝗂ᥴᥱ ᥉𝗍ᥲ𝗍ᥙ𐑈</b>\n\n🤖 mᥲ𝗂ᥒ ᑲ᥆𝗍: ${global.conn?.user ? '🟢 ᥆ᥒᥣ𝗂ᥒᥱ' : '🔴 ᥆𝖿𝖿ᥣ𝗂ᥒᥱ'}\n📦 𝗂ᥒ᥉𝗍ᥲᥣᥣᥱժ ᑲ᥆𝗍𐑈: <b>${num(all.length)}</b>\n🟢 ᥆ᥒᥣ𝗂ᥒᥱ ᥒ᥆ᥕ: <b>${num(on)}</b>\n${bar(on, all.length || 1)}\n👥 ᥙ᥉ᥱꭇ𐑈: <b>${num(Object.keys(DB.get().users).length)}</b>\n⏱ ᥙρ𝗍𝗂mᥱ: ${dur(Date.now() - app.startedAt)}\n💾 mᥱm᥆ꭇᥡ: ${num(mem)} MB `,
    kb: [[B.cb('🔄 ꭇᥱ𝖿ꭇᥱ᥉һ', 'stat', 'primary')], homeRow],
  })
}
async function help(ctx) {
  return screen(ctx, {
    img: 'help',
    text: `❓ <b>һ᥆ᥕ ժ᥆ 𝗂 𝗂ᥒ᥉𝗍ᥲᥣᥣ mᥡ ᑲ᥆𝗍?</b>\n\n𝟏️⃣ ρꭇᥱ᥉𐑈 “🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᥲ ᥒᥱᥕ ᑲ᥆𝗍”\n𝟐️⃣ ᥉ᥱᥒժ ᥡ᥆ᥙꭇ ᥒᥙmᑲᥱꭇ ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆ᥙᥒ𝗍ꭇᥡ ᥴ᥆ժᥱ\n𝟑️⃣ ᥴ᥆ρᥡ 𝗍һᥱ ᥴ᥆ժᥱ 𝗂 ᥉ᥱᥒժ ᥡ᥆ᥙ\n𝟒️⃣ ᥕһᥲ𝗍᥉ᥲρρ ← ᥣ𝗂ᥒƙᥱժ ժᥱ᥎𝗂ᥴᥱ𐑈 ← ᥣ𝗂ᥒƙ ᥲ ժᥱ᥎𝗂ᥴᥱ ← ᥣ𝗂ᥒƙ ᥕ𝗂𝗍һ ρһ᥆ᥒᥱ ᥒᥙmᑲᥱꭇ ← ᥱᥒ𝗍ᥱꭇ 𝗍һᥱ ᥴ᥆ժᥱ\n𝟓️⃣ ᥲ𝖿𝗍ᥱꭇ ρᥲ𝗂ꭇ𝗂ᥒ𝗀 ᥡ᥆ᥙꭇ ᑲ᥆𝗍 ꭇᥙᥒ𐑈 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴᥲᥣᥣᥡ 🟢\n\n<b>ᥴ᥆mmᥲᥒժ𐑈:</b>\n/start mᥱᥒᥙ · /new 𝗂ᥒ᥉𝗍ᥲᥣᥣ · /bots mᥡ ᑲ᥆𝗍𐑈 · /ref 𝗂ᥒ᥎𝗂𝗍ᥱ 𝖿ꭇ𝗂ᥱᥒժ𐑈 · /id mᥡ 𝗂ժ · /cancel ᥴᥲᥒᥴᥱᥣ `,
    kb: [[B.cb('🚀 ᥉𝗍ᥲꭇ𝗍 𝗂ᥒ᥉𝗍ᥲᥣᥣ𝗂ᥒ𝗀', 'inst', 'success')], homeRow],
  })
}

return { botEmoji, botStatus, channels, missingSub, subGate, home, beginInstall, onNumber, runInstall, wireEvents, cancelFlow, newCode, myBots, botPanel, botAction, confirmDelete, doDelete, askRename, onRename, confirmRelink, doRelink, account, referral, status, help }
})()

/* ════════ handlers/dev.js ════════ */
const D = (() => {
/** لوحة تحكم المطور */
const { app, setState, getState, clearState } = APP
const { B, esc, screen, say, toast, bar, num, ago, dur, dateStr, timeStr, userLink, limitOf, planOf } = UI
const { cfg, isDev } = CFG
const { botEmoji, channels } = U

const PER = 8
const guard = (ctx) => { if (isDev(ctx.uid)) return true; if (ctx.q) toast(app.tg, ctx.q, '⛔ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥆ᥒᥣᥡ', true); return false }

async function panel(ctx) {
  if (!guard(ctx)) return
  const d = DB.get(), bots = Object.values(d.bots), on = bots.filter((b) => app.wa.isOnline(b.number)).length
  return screen(ctx, {
    img: 'dev',
    text: `👑 <b>ᥴ᥆ᥒ𝗍ꭇ᥆ᥣ ρᥲᥒᥱᥣ</b>\n\n👥 ᥙ᥉ᥱꭇ𐑈: <b>${num(Object.keys(d.users).length)}</b>\n🤖 ᑲ᥆𝗍𐑈: <b>${num(bots.length)}</b>  (🟢 ${num(on)})\n🛠 mᥲ𝗂ᥒ𝗍ᥱᥒᥲᥒᥴᥱ: ${d.settings.maintenance ? '🔴 On' : '🟢 Off'}`,
    kb: [
      [B.cb('📊 ᥉𝗍ᥲ𝗍𐑈', 'd_stats', 'primary'), B.cb('👥 ᥙ᥉ᥱꭇ𐑈', 'd_users:0', 'primary')],
      [B.cb('🤖 ᥲᥣᥣ ᑲ᥆𝗍𐑈', 'd_bots:0', 'primary'), B.cb('📢 ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍', 'd_bc', 'success')],
      [B.cb('🚫 ᑲᥲᥒ', 'd_ban', 'danger'), B.cb('✅ ᥙᥒᑲᥲᥒ', 'd_unban', 'success')],
      [B.cb('⚙️ ᥉ᥱ𝗍𝗍𝗂ᥒ𝗀𐑈', 'd_set'), B.cb('📜 ᥣ᥆𝗀', 'd_log')],
      [B.cb('💾 ᑲᥲᥴƙᥙρ', 'd_bak'), B.cb('🧹 ᥴᥣᥱᥲᥒ', 'd_clean')],
      [B.cb('🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍', 'd_rst', 'danger'), B.cb('🏠', 'home')],
    ],
  })
}

async function stats(ctx) {
  if (!guard(ctx)) return
  const d = DB.get(), users = Object.values(d.users), bots = Object.values(d.bots)
  const on = bots.filter((b) => app.wa.isOnline(b.number)).length, stopped = bots.filter((b) => app.wa.isStopped(b.number)).length
  const day = Date.now() - 86400_000, mem = Math.round(process.memoryUsage().rss / 1048576)
  return screen(ctx, {
    img: 'stats',
    text:
      `📊 <b>᥉𝗍ᥲ𝗍𐑈</b>\n\n👥 ᥙ᥉ᥱꭇ𐑈: <b>${num(users.length)}</b>  (ᥒᥱᥕ 𝟐𝟒һ: ${num(users.filter((u) => u.joined > day).length)})\n💎 ᥎𝗂ρ: ${num(users.filter((u) => u.vip).length)}   🚫 ᑲᥲᥒᥒᥱժ: ${num(users.filter((u) => u.banned).length)}\n🎁 ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ𐑈: ${num(users.reduce((a, u) => a + (u.refCount || 0), 0))}\n\n ` +
      `🤖 ᑲ᥆𝗍𐑈: <b>${num(bots.length)}</b>\n🟢 ${num(on)} ${bar(on, bots.length || 1)}\n⏸ ᥉𝗍᥆ρρᥱժ: ${num(stopped)}   🔴 ժ𝗂᥉ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ: ${num(bots.length - on - stopped)}\n📈 𝗍᥆𝗍ᥲᥣ 𝗂ᥒ᥉𝗍ᥲᥣᥣ𐑈: ${num(d.stats.installs)}\n\n ` +
      `⏱ ᥙρ𝗍𝗂mᥱ: ${dur(Date.now() - app.startedAt)}   💾 ${num(mem)}mᑲ`,
    kb: [[B.cb('🔄 ꭇᥱ𝖿ꭇᥱ᥉һ', 'd_stats', 'primary')], [B.cb('🔙 ρᥲᥒᥱᥣ', 'd')]],
  })
}

async function applyBan(u, banned) {
  u.banned = banned; DB.log('ban', `${banned ? 'حظر' : 'فك حظر'} ${u.id}`); DB.save()
  for (const b of DB.userBots(u.id)) { if (banned) await app.wa.stopBot(b.number).catch(() => {}); else app.wa.reviveBot(b.number) }
  say(app.tg, u.id, banned ? '🚫 ᥡ᥆ᥙ ᥕᥱꭇᥱ ᑲᥲᥒᥒᥱժ 𝖿ꭇ᥆m ᥙ᥉𝗂ᥒ𝗀 𝗍һᥱ ᥉ᥱꭇ᥎𝗂ᥴᥱ.' : '✅ ᥡ᥆ᥙ ᥕᥱꭇᥱ ᥙᥒᑲᥲᥒᥒᥱժ. ᥉ᥱᥒժ /start').catch(() => {})
}

/* ───── المستخدمون ───── */
async function usersList(ctx, page = 0) {
  if (!guard(ctx)) return
  const all = Object.values(DB.get().users).sort((a, b) => b.last - a.last)
  const pages = Math.max(1, Math.ceil(all.length / PER)); page = Math.min(Math.max(0, page), pages - 1)
  const kb = all.slice(page * PER, page * PER + PER).map((u) => [B.cb(`${u.banned ? '🚫' : u.vip ? '💎' : '👤'} ${u.name.slice(0, 18)} · 🤖${DB.userBots(u.id).length}`, `d_u:${u.id}`)])
  if (pages > 1) kb.push([B.cb('⬅️', `d_users:${page - 1}`), B.cb(`${num(page + 1)} / ${num(pages)}`, 'noop'), B.cb('➡️', `d_users:${page + 1}`)])
  kb.push([B.cb('🔙 ρᥲᥒᥱᥣ', 'd')])
  return screen(ctx, { img: 'users', text: `👥 <b>ᥙ᥉ᥱꭇ𐑈</b> (${num(all.length)})\n\n𝗍ᥲρ ᥲ ᥙ᥉ᥱꭇ 𝗍᥆ mᥲᥒᥲ𝗀ᥱ 𝗍һᥱm. ᥆ꭇ ᥉ᥱᥒժ <code>/user 𝗂ժ</code>`, kb })
}
async function userCard(ctx, id) {
  if (!guard(ctx)) return
  const u = DB.user(id); if (!u) return say(app.tg, ctx.chatId, '❌ ᥙ᥉ᥱꭇ ᥒ᥆𝗍 𝖿᥆ᥙᥒժ.')
  const bots = DB.userBots(id), lim = limitOf(u, isDev(id))
  const kb = [
    [u.banned ? B.cb('✅ ᥙᥒᑲᥲᥒ', `d_ub:${id}`, 'success') : B.cb('🚫 ᑲᥲᥒ', `d_ub:${id}`, 'danger'), u.vip ? B.cb('💎 ꭇᥱm᥆᥎ᥱ ᥎𝗂ρ', `d_uv:${id}`) : B.cb('💎 mᥲƙᥱ ᥎𝗂ρ', `d_uv:${id}`, 'success')],
    [B.cb('➖ ᑲ᥆𝗍𐑈 ᥣ𝗂m𝗂𝗍', `d_ul:${id}:-1`), B.cb(`${lim === Infinity ? '∞' : num(lim)}`, 'noop'), B.cb('➕ ᑲ᥆𝗍𐑈 ᥣ𝗂m𝗂𝗍', `d_ul:${id}:1`)],
    ...bots.slice(0, 6).map((b) => [B.cb(`${botEmoji(b.number)} ${b.label} · +${b.number}`, `bot:${b.number}`)]),
    [B.cb('🔙 ᥙ᥉ᥱꭇ𐑈', 'd_users:0')],
  ]
  return screen(ctx, {
    img: 'users',
    text: `👤 <b>${esc(u.name)}</b>\n\n🆔 <code>${u.id}</code>${u.username ? `\n🔗 @${esc(u.username)}` : ''}\n💳 ${planOf(u, isDev(id))}${u.banned ? '\n🚫 <b>Banned</b>' : ''}\n🤖 ᑲ᥆𝗍𐑈: ${num(bots.length)} / ${lim === Infinity ? '∞' : num(lim)}\n🎁 ᥉ᥙᥴᥴᥱ᥉᥉𝖿ᥙᥣ 𝗂ᥒ᥎𝗂𝗍ᥱ𐑈: ${num(u.refCount || 0)}\n📅 ȷ᥆𝗂ᥒᥱժ: ${dateStr(u.joined)}\n🕒 ᥣᥲ᥉𝗍 ᥲᥴ𝗍𝗂᥎ᥱ: ${ago(u.last)} `,
    kb,
  })
}
async function userAct(ctx, act, id, arg) {
  if (!guard(ctx)) return
  const u = DB.user(id); if (!u) return toast(app.tg, ctx.q, 'ᥒ᥆𝗍 𝖿᥆ᥙᥒժ', true)
  if (act === 'ub') { if (isDev(id)) return toast(app.tg, ctx.q, 'ᥴᥲᥒᥒ᥆𝗍 ᑲᥲᥒ ᥲ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ', true); await applyBan(u, !u.banned) }
  if (act === 'uv') { u.vip = !u.vip; DB.log('vip', `${u.vip ? 'ترقية' : 'إلغاء ترقية'} ${id}`); say(app.tg, id, u.vip ? '💎 ᥡ᥆ᥙ ᥕᥱꭇᥱ ᥙρ𝗀ꭇᥲժᥱժ 𝗍᥆ ᥎𝗂ρ! ᥡ᥆ᥙꭇ ᥲᥣᥣ᥆ᥕᥱժ ᑲ᥆𝗍𐑈 𝗂ᥒᥴꭇᥱᥲ᥉ᥱժ.' : 'ℹ️ 𝗍һᥱ ᥎𝗂ρ ρᥣᥲᥒ ᥕᥲ𐑈 ᥴᥲᥒᥴᥱᥣᥱժ.').catch(() => {}) }
  if (act === 'ul') {
    // نعدّل الحد الأساسي فقط (بدون مكافأة الدعوات حتى لا تتضاعف)
    const baseLim = u.limit ?? (u.vip ? cfg().vipLimit : cfg().defaultLimit)
    u.limit = Math.max(0, baseLim + Number(arg)); DB.log('limit', `حد ${id} = ${u.limit}`)
  }
  DB.save(); await toast(app.tg, ctx.q, '✅ ժ᥆ᥒᥱ')
  return userCard(ctx, id)
}

/* ───── كل البوتات ───── */
async function botsList(ctx, page = 0) {
  if (!guard(ctx)) return
  const all = Object.values(DB.get().bots).sort((a, b) => b.created - a.created)
  if (!all.length) return screen(ctx, { img: 'bots', text: '🤖 <b>ᥲᥣᥣ ᑲ᥆𝗍𐑈</b>\n\nᥒ᥆ ᑲ᥆𝗍𐑈.', kb: [[B.cb('🔙 ρᥲᥒᥱᥣ', 'd')]] })
  const pages = Math.ceil(all.length / PER); page = Math.min(Math.max(0, page), pages - 1)
  const kb = all.slice(page * PER, page * PER + PER).map((b) => [B.cb(`${botEmoji(b.number)} +${b.number} · ${(DB.user(b.owner)?.name || '?').slice(0, 12)}`, `bot:${b.number}`)])
  if (pages > 1) kb.push([B.cb('⬅️', `d_bots:${page - 1}`), B.cb(`${num(page + 1)} / ${num(pages)}`, 'noop'), B.cb('➡️', `d_bots:${page + 1}`)])
  kb.push([B.cb('🔙 ρᥲᥒᥱᥣ', 'd')])
  return screen(ctx, { img: 'bots', text: `🤖 <b>ᥲᥣᥣ ᑲ᥆𝗍𐑈</b> (${num(all.length)})`, kb })
}

/* ───── حظر بالمعرف ───── */
async function askId(ctx, kind) {
  if (!guard(ctx)) return
  const m = await screen(ctx, { img: 'ban', text: kind === 'ban' ? '🚫 <b>ᑲᥲᥒ ᥲ ᥙ᥉ᥱꭇ</b>\n\n᥉ᥱᥒժ 𝗍һᥱ ᥙ᥉ᥱꭇ 𝗂ժ (ᥒᥙmᑲᥱꭇ).' : '✅ <b>ᥙᥒᑲᥲᥒ</b>\n\n᥉ᥱᥒժ 𝗍һᥱ ᥙ᥉ᥱꭇ 𝗂ժ (ᥒᥙmᑲᥱꭇ).', kb: [[B.cb('↩️ ᥴᥲᥒᥴᥱᥣ', 'd', 'danger')]] })
  setState(ctx.uid, { t: kind, msg: m })
}
async function onId(ctx, text) {
  const st = getState(ctx.uid); clearState(ctx.uid)
  const id = String(text || '').replace(/\D/g, '')
  const u = DB.user(id)
  if (!u) { await say(app.tg, ctx.chatId, '❌ 𝗂 ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 𝖿𝗂ᥒժ 𝗍һ𝗂𐑈 ᥙ᥉ᥱꭇ 𝗂ᥒ 𝗍һᥱ ժᥲ𝗍ᥲᑲᥲ᥉ᥱ.'); return }
  if (isDev(id)) { await say(app.tg, ctx.chatId, '⛔ ᥴᥲᥒᥒ᥆𝗍 ᑲᥲᥒ ᥲ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ.'); return }
  await applyBan(u, st?.t === 'ban')
  await say(app.tg, ctx.chatId, u.banned ? `🚫 <code>${id}</code> ᥕᥲ𐑈 ᑲᥲᥒᥒᥱժ ᥲᥒժ 𝗍һᥱ𝗂ꭇ ᑲ᥆𝗍𐑈 ᥉𝗍᥆ρρᥱժ.` : `✅ <code>${id}</code> ᥕᥲ𐑈 ᥙᥒᑲᥲᥒᥒᥱժ.`)
}

/* ───── الإذاعة ───── */
async function askBroadcast(ctx) {
  if (!guard(ctx)) return
  if (app.bcRunning) return toast(app.tg, ctx.q, '⏳ ᥲ ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ ꭇᥙᥒᥒ𝗂ᥒ𝗀', true)
  const m = await screen(ctx, { img: 'broadcast', text: '📢 <b>ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍</b>\n\n᥉ᥱᥒժ 𝗍һᥱ mᥱ᥉᥉ᥲ𝗀ᥱ ᥡ᥆ᥙ ᥕᥲᥒ𝗍 𝗍᥆ ᥉ᥱᥒժ 𝗍᥆ ᥲᥣᥣ ᥙ᥉ᥱꭇ𐑈 (𝗍ᥱx𝗍, 𝗂mᥲ𝗀ᥱ ᥕ𝗂𝗍һ ᥴᥲρ𝗍𝗂᥆ᥒ, ...).', kb: [[B.cb('↩️ ᥴᥲᥒᥴᥱᥣ', 'd', 'danger')]] })
  setState(ctx.uid, { t: 'bc', msg: m })
}
async function onBroadcastMsg(ctx, message) {
  const st = getState(ctx.uid); clearState(ctx.uid)
  const targets = Object.values(DB.get().users).filter((u) => !u.banned && !u.blocked)
  setState(ctx.uid, { t: 'bcgo', from: message.chat.id, mid: message.message_id, msg: st?.msg })
  await say(app.tg, ctx.chatId, `📢 <b>ᥴ᥆ᥒ𝖿𝗂ꭇm ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍</b>\n\n𝗍һᥱ mᥱ᥉᥉ᥲ𝗀ᥱ ᥲᑲ᥆᥎ᥱ ᥕ𝗂ᥣᥣ ꭇᥱᥲᥴһ <b>${num(targets.length)}</b> ᥙ᥉ᥱꭇ𐑈.`, [[B.cb('✅ ᥉ᥱᥒժ ᥒ᥆ᥕ', 'd_bcgo', 'success'), B.cb('❌ ᥴᥲᥒᥴᥱᥣ', 'd_bcno', 'danger')]])
}
async function broadcastGo(ctx) {
  if (!guard(ctx)) return
  const st = getState(ctx.uid); if (!st || st.t !== 'bcgo') return toast(app.tg, ctx.q, '𝗍𝗂mᥱժ ᥆ᥙ𝗍, ᥉𝗍ᥲꭇ𝗍 ᥆᥎ᥱꭇ.', true)
  if (app.bcRunning) return toast(app.tg, ctx.q, '⏳ ᥲ ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ ꭇᥙᥒᥒ𝗂ᥒ𝗀', true)
  clearState(ctx.uid); app.bcRunning = true
  const targets = Object.values(DB.get().users).filter((u) => !u.banned && !u.blocked)
  await toast(app.tg, ctx.q, '🚀 ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍 ᥉𝗍ᥲꭇ𝗍ᥱժ')
  const prog = await say(app.tg, ctx.chatId, `📤 ᥉ᥱᥒժ𝗂ᥒ𝗀… 𝟎 / ${num(targets.length)}`)
  let ok = 0, bad = 0
  ;(async () => {
    for (let i = 0; i < targets.length; i++) {
      const u = targets[i]
      try { await app.tg.call('copyMessage', { chat_id: u.id, from_chat_id: st.from, message_id: st.mid }); ok++ }
      catch (e) { bad++; if (e.code === 403 || /blocked|deactivated|chat not found/i.test(e.description)) u.blocked = true }
      if ((i + 1) % 25 === 0) app.tg.call('editMessageText', { chat_id: ctx.chatId, message_id: prog.message_id, text: `📤 ᥉ᥱᥒժ𝗂ᥒ𝗀… ${num(i + 1)} / ${num(targets.length)}` }).catch(() => {})
      await new Promise((r) => setTimeout(r, 40))
    }
    app.bcRunning = false; DB.log('broadcast', `ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍: ✅${ok} ❌${bad}`); DB.save()
    await app.tg.call('editMessageText', { chat_id: ctx.chatId, message_id: prog.message_id, text: `✅ ᑲꭇ᥆ᥲժᥴᥲ᥉𝗍 𝖿𝗂ᥒ𝗂᥉һᥱժ\n\n📨 ժᥱᥣ𝗂᥎ᥱꭇᥱժ: ${num(ok)}\n❌ 𝖿ᥲ𝗂ᥣᥱժ: ${num(bad)}` }).catch(() => {})
  })().catch(() => { app.bcRunning = false })
}
async function broadcastNo(ctx) { clearState(ctx.uid); await toast(app.tg, ctx.q, 'ᥴᥲᥒᥴᥱᥣᥱժ'); return panel(ctx) }

/* ───── الإعدادات ───── */
const TOGGLES = [['maintenance', '🛠 mᥲ𝗂ᥒ𝗍ᥱᥒᥲᥒᥴᥱ m᥆ժᥱ', true], ['installs', '🚀 𝗂ᥒ᥉𝗍ᥲᥣᥣ𝗂ᥒ𝗀 𝗂𐑈 ᥆ρᥱᥒ', false], ['forceSub', '📢 𝖿᥆ꭇᥴᥱժ ᥉ᥙᑲ᥉ᥴꭇ𝗂ρ𝗍𝗂᥆ᥒ', false], ['notifyDev', '🔔 ᥒ᥆𝗍𝗂𝖿ᥡ mᥱ ᥆ᥒ ᥱ᥎ᥱꭇᥡ 𝗂ᥒ᥉𝗍ᥲᥣᥣ', false]]
async function settings(ctx) {
  if (!guard(ctx)) return
  const s = DB.get().settings, ch = channels()
  const kb = TOGGLES.map(([k, label, dangerOn]) => [B.cb(`${s[k] ? '✅' : '❌'} ${label}`, `d_t:${k}`, s[k] ? (dangerOn ? 'danger' : 'success') : undefined)])
  kb.push([B.cb('📌 ᥉ᥱ𝗍 ᥱx𝗍ꭇᥲ ᥴһᥲᥒᥒᥱᥣ𐑈', 'd_fs', 'primary'), B.cb('🗑 ᥴᥣᥱᥲꭇ ᥱx𝗍ꭇᥲ𐑈', 'd_fsclr', 'danger')], [B.cb('🔙 ρᥲᥒᥱᥣ', 'd')])
  return screen(ctx, { img: 'settings', text: `⚙️ <b>᥉ᥱ𝗍𝗍𝗂ᥒ𝗀𐑈</b>\n\n𝗍ᥲρ ᥲᥒᥡ ᥆ρ𝗍𝗂᥆ᥒ 𝗍᥆ 𝗍᥆𝗀𝗀ᥣᥱ 𝗂𝗍.\n\n📢 ᥉ᥙᑲ᥉ᥴꭇ𝗂ρ𝗍𝗂᥆ᥒ ᥴһᥲᥒᥒᥱᥣ𐑈: ${ch.length ? ch.map(esc).join(' , ') : 'None'}\n🔒 𝗍һᥱ ᥴһᥲᥒᥒᥱᥣ ${esc(CFG.MAIN_CHANNEL)} 𝗂𐑈 ᥲᥣᥕᥲᥡ𐑈 𝖿᥆ꭇᥴᥱժ ᥲᥒժ ᥴᥲᥒᥒ᥆𝗍 ᑲᥱ ᥴᥣᥱᥲꭇᥱժ.`, kb })
}
async function toggleSetting(ctx, key) {
  if (!guard(ctx)) return
  if (!TOGGLES.some((t) => t[0] === key)) return
  const v = DB.toggle(key); DB.log('setting', `${key} = ${v}`)
  await toast(app.tg, ctx.q, v ? '✅ ᥆ᥒ' : '❌ ᥆𝖿𝖿'); return settings(ctx)
}
async function askChannels(ctx) {
  if (!guard(ctx)) return
  const m = await screen(ctx, { img: 'settings', text: '📌 <b>ᥱx𝗍ꭇᥲ ᥉ᥙᑲ᥉ᥴꭇ𝗂ρ𝗍𝗂᥆ᥒ ᥴһᥲᥒᥒᥱᥣ𐑈</b>\n\n᥉ᥱᥒժ 𝗍һᥱ ᥴһᥲᥒᥒᥱᥣ 𝗂ժ𐑈 ᥉ᥱρᥲꭇᥲ𝗍ᥱժ ᑲᥡ ᥲ ᥉ρᥲᥴᥱ ᥆ꭇ ᥲ ᥒᥱᥕ ᥣ𝗂ᥒᥱ, ᥣ𝗂ƙᥱ:\n<code>@channel1 @channel2</code>\n\n⚠️ 𝗍һᥱ ᑲ᥆𝗍 mᥙ᥉𝗍 ᑲᥱ ᥲᥒ <b>ᥲժm𝗂ᥒ</b> 𝗂ᥒ 𝗍һᥱ ᥴһᥲᥒᥒᥱᥣ 𝗍᥆ ᥎ᥱꭇ𝗂𝖿ᥡ 𝗍һᥱ ᥉ᥙᑲ᥉ᥴꭇ𝗂ρ𝗍𝗂᥆ᥒ.', kb: [[B.cb('↩️ ᥴᥲᥒᥴᥱᥣ', 'd_set', 'danger')]] })
  setState(ctx.uid, { t: 'fs', msg: m })
}
async function onChannels(ctx, text) {
  const st = getState(ctx.uid); clearState(ctx.uid)
  const list = String(text || '').split(/[\s,]+/).map((x) => x.trim()).filter((x) => /^@[A-Za-z0-9_]{4,}$/.test(x))
  if (!list.length) return say(app.tg, ctx.chatId, '⚠️ 𝗂 ᥴ᥆ᥙᥣժ ᥒ᥆𝗍 𝖿𝗂ᥒժ ᥎ᥲᥣ𝗂ժ 𝗂ժ𐑈 (𝗍һᥱᥡ ᥉𝗍ᥲꭇ𝗍 ᥕ𝗂𝗍һ @).')
  DB.get().settings.channels = list; DB.save(); DB.log('setting', `ᥴһᥲᥒᥒᥱᥣ𐑈: ${list.join(' ')}`)
  return settings({ ...ctx, msg: st?.msg })
}
async function clearChannels(ctx) { if (!guard(ctx)) return; DB.get().settings.channels = []; DB.save(); await toast(app.tg, ctx.q, 'ᥱx𝗍ꭇᥲ𐑈 ᥴᥣᥱᥲꭇᥱժ'); return settings(ctx) }

/* ───── سجل / نسخة / تنظيف / إعادة تشغيل ───── */
async function logs(ctx) {
  if (!guard(ctx)) return
  const rows = DB.get().logs.slice(-14).reverse().map((l) => `<code>${timeStr(l.t)}</code> ${esc(l.text).slice(0, 80)}`)
  return screen(ctx, { img: 'logs', text: `📜 <b>ᥣᥲ𝗍ᥱ᥉𝗍 ᥱ᥎ᥱᥒ𝗍𐑈</b>\n\n${rows.join('\n') || 'No events.'}`, kb: [[B.cb('🔄 ꭇᥱ𝖿ꭇᥱ᥉һ', 'd_log', 'primary')], [B.cb('🔙 ρᥲᥒᥱᥣ', 'd')]] })
}
async function backup(ctx) {
  if (!guard(ctx)) return
  DB.save(true)
  await toast(app.tg, ctx.q, '💾 ᥉ᥱᥒժ𝗂ᥒ𝗀…')
  await app.tg.call('sendDocument', { chat_id: ctx.chatId, document: { file: DB.file, name: `backup-${new Date().toISOString().slice(0, 10)}.json` }, caption: '💾 ժᥲ𝗍ᥲᑲᥲ᥉ᥱ ᥴ᥆ρᥡ (ᥙ᥉ᥱꭇ𐑈 ᥲᥒժ ᑲ᥆𝗍𐑈 ժᥲ𝗍ᥲ, ᥕ𝗂𝗍һ᥆ᥙ𝗍 ᥕһᥲ𝗍᥉ᥲρρ ᥉ᥱ᥉᥉𝗂᥆ᥒ𐑈).' })
}
async function clean(ctx) {
  if (!guard(ctx)) return
  const live = new Set(app.wa.listBots().map((b) => b.number)); let n = 0
  for (const b of Object.values(DB.get().bots)) if (!live.has(b.number) && !app.pending.has(b.number)) { delete DB.get().bots[b.number]; n++ }
  DB.save(); DB.log('clean', `ᥴᥣᥱᥲᥒ ${n}`)
  await toast(app.tg, ctx.q, n ? `🧹 ժᥱᥣᥱ𝗍ᥱժ ${n} ꭇᥱᥴ᥆ꭇժ𐑈 ᥕ𝗂𝗍һ᥆ᥙ𝗍 ᥲ ᥉ᥱ᥉᥉𝗂᥆ᥒ` : '✨ ᥒ᥆𝗍һ𝗂ᥒ𝗀 𝗍᥆ ᥴᥣᥱᥲᥒ', true)
}
async function askRestart(ctx) {
  if (!guard(ctx)) return
  if (!cfg().allowRestart) return toast(app.tg, ctx.q, 'ꭇᥱ᥉𝗍ᥲꭇ𝗍 𝗂𐑈 ժ𝗂᥉ᥲᑲᥣᥱժ 𝗂ᥒ 𝗍һᥱ ᥉ᥱ𝗍𝗍𝗂ᥒ𝗀𐑈', true)
  return screen(ctx, { img: 'warn', text: '🔄 <b>ꭇᥱ᥉𝗍ᥲꭇ𝗍 𝗍һᥱ ρꭇ᥆ᥴᥱ᥉𐑈?</b>\n\n𝗍һᥱ mᥲ𝗂ᥒ ᑲ᥆𝗍 ᥲᥒժ ᥲᥣᥣ ᥉ᥙᑲ-ᑲ᥆𝗍𐑈 ᥕ𝗂ᥣᥣ ᥉𝗍᥆ρ, 𝗍һᥱᥒ 𝗍һᥱ һ᥆᥉𝗍 ᥉𝗍ᥲꭇ𝗍𐑈 𝗂𝗍 ᥲ𝗀ᥲ𝗂ᥒ.\n\n⚠️ mᥲƙᥱ ᥉ᥙꭇᥱ ᥡ᥆ᥙꭇ һ᥆᥉𝗍 ꭇᥱ᥉𝗍ᥲꭇ𝗍𐑈 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴᥲᥣᥣᥡ ᥲ𝖿𝗍ᥱꭇ ᥱx𝗂𝗍, ᥆𝗍һᥱꭇᥕ𝗂᥉ᥱ ᥡ᥆ᥙ ᥕ𝗂ᥣᥣ ᥒᥱᥱժ 𝗍᥆ ᥉𝗍ᥲꭇ𝗍 𝗂𝗍 mᥲᥒᥙᥲᥣᥣᥡ.', kb: [[B.cb('✅ ᥡᥱ𐑈, ꭇᥱ᥉𝗍ᥲꭇ𝗍', 'd_rst!', 'danger'), B.cb('↩️ ᥙᥒժ᥆', 'd', 'success')]] })
}
async function doRestart(ctx) {
  if (!guard(ctx) || !cfg().allowRestart) return
  DB.log('restart', `ᑲᥡ ${ctx.uid}`); DB.save(true)
  await toast(app.tg, ctx.q, '🔄 ꭇᥱ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀…')
  setTimeout(() => process.exit(0), 1500)
}

return { panel, stats, applyBan, usersList, userCard, userAct, botsList, askId, onId, askBroadcast, onBroadcastMsg, broadcastGo, broadcastNo, settings, toggleSetting, askChannels, onChannels, clearChannels, logs, backup, clean, askRestart, doRestart }
})()

/* ════════ index.js ════════ */
/**
 * 🤖 بوت تنصيب تيليجرام — يُشغَّل داخل البوت الرئيسي ويشارك نفس نواة التنصيب (lib/webinstall.js)
 * التشغيل:  import('./telegram.js').then(m => m.startTelegram())
 */
const { cfg, isDev } = CFG
const { Tg } = API
const { app, getState, clearState } = APP
const { B, say, toast, screen } = UI

const tag = chalk.cyanBright('[TG-INSTALLER]')
const chains = new Map()
/** تنفيذ متسلسل لكل مستخدم كي لا تتداخل ضغطاته */
function queue(uid, fn) {
  const prev = chains.get(uid) || Promise.resolve()
  const next = prev.then(fn, fn).catch((e) => console.error(tag, 'error:', e?.stack || e)).finally(() => { if (chains.get(uid) === next) chains.delete(uid) })
  chains.set(uid, next)
}

/* ───── حماية من السبام: أكثر من ٨ طلبات خلال ٥ ثوان ───── */
const hits = new Map()
setInterval(() => hits.clear(), 600_000).unref?.()
function flooded(uid) {
  const now = Date.now(), a = (hits.get(uid) || []).filter((t) => now - t < 5000)
  a.push(now); hits.set(uid, a)
  return a.length > 8
}

async function banned(ctx) {
  await screen(ctx, { img: 'banned', text: '🚫 <b>ᥡ᥆ᥙ ᥲꭇᥱ ᑲᥲᥒᥒᥱժ</b>\n\nᥡ᥆ᥙ ᥕᥱꭇᥱ ᑲᥣ᥆ᥴƙᥱժ 𝖿ꭇ᥆m ᥙ᥉𝗂ᥒ𝗀 𝗍һ𝗂𐑈 ᥉ᥱꭇ᥎𝗂ᥴᥱ. ᥴ᥆ᥒ𝗍ᥲᥴ𝗍 𝗍һᥱ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ 𝗂𝖿 𝗍һ𝗂𐑈 𝗂𐑈 ᥲ m𝗂᥉𝗍ᥲƙᥱ.', kb: [] }).catch(() => {})
}


/* ───────────── اختيار اللغة ───────────── */
async function langPicker(ctx, first) {
  const text = '🌐 <b>Choose your language</b>\n<b>اختر لغتك</b>'
  const kb = [[B.cb('🇬🇧 English', 'lang:en:' + (first ? 1 : 0), 'primary'), B.cb('🇸🇦 العربية', 'lang:ar:' + (first ? 1 : 0), 'primary')]]
  return screen(ctx, { img: 'welcome', text, kb, raw: true })
}

/* ───────────── الرسائل ───────────── */
async function onMessage(m) {
  if (!m.from || m.from.is_bot || m.chat.type !== 'private') return
  const uid = String(m.from.id), existed = !!DB.user(uid), user = DB.ensureUser(m.from)
  const ctx = { tg: app.tg, chatId: m.chat.id, uid, user, from: m.from, dev: isDev(uid) }
  if (user.banned && !ctx.dev) return banned(ctx)

  const text = (m.text || m.caption || '').trim()
  const cmd = text.startsWith('/') ? text.split(/\s+/)[0].slice(1).split('@')[0].toLowerCase() : null
  const arg = text.replace(/^\/\S+\s*/, '').trim()

  // تسجيل الدعوة (رابط start=ref_ID) للمستخدمين الجدد فقط
  if (cmd === 'start' && !existed && /^ref_\d+$/.test(arg)) {
    const r = arg.slice(4)
    if (r !== uid && DB.user(r)) { user.ref = r; DB.save() }
  }

  // اللغة: أول مرة (أو /lang) يختار المستخدم English أو العربية
  if (cmd === 'lang') { clearState(uid); return langPicker(ctx, false) }
  if (!user.lang && (text || cmd)) { clearState(uid); return langPicker(ctx, true) }

  // الاشتراك الإجباري على كل شيء (عدا المطورين وأمر /id)
  if (!ctx.dev && cmd !== 'id' && (text || cmd) && await U.subGate(ctx)) return

  // حالة محادثة قيد الانتظار (وليست أمرا)
  const st = getState(uid)
  if (st && !cmd) {
    if (st.t === 'num') return U.onNumber(ctx, text)
    if (st.t === 'ren') return U.onRename(ctx, text)
    if (ctx.dev && (st.t === 'ban' || st.t === 'unban')) return D.onId(ctx, text)
    if (ctx.dev && st.t === 'bc') return D.onBroadcastMsg(ctx, m)
    if (ctx.dev && st.t === 'fs') return D.onChannels(ctx, text)
  }
  if (cmd) clearState(uid)

  switch (cmd) {
    case 'start': case 'menu': return U.home(ctx, cmd === 'start')
    case 'new': case 'install': return U.beginInstall(ctx)
    case 'bots': return U.myBots(ctx, 0)
    case 'help': return U.help(ctx)
    case 'ref': return U.referral(ctx)
    case 'id': return say(app.tg, ctx.chatId, `🆔 ᥡ᥆ᥙꭇ 𝗂ժ: <code>${uid}</code>`)
    case 'cancel': return U.cancelFlow(ctx)
    case 'panel': case 'admin': return ctx.dev ? D.panel(ctx) : undefined
    case 'stats': return ctx.dev ? D.stats(ctx) : U.status(ctx)
    case 'broadcast': return ctx.dev ? D.askBroadcast(ctx) : undefined
    case 'user': return ctx.dev ? D.userCard(ctx, arg.replace(/\D/g, '')) : undefined
    case 'ban': case 'unban': {
      if (!ctx.dev) return
      const id = arg.replace(/\D/g, ''); const u = DB.user(id)
      if (!u) return say(app.tg, ctx.chatId, '❌ ᥙᥒƙᥒ᥆ᥕᥒ ᥙ᥉ᥱꭇ. ᥙ᥉ᥲ𝗀ᥱ: <code>/ban 𝗂ժ</code>')
      if (isDev(id)) return say(app.tg, ctx.chatId, '⛔ ᥴᥲᥒᥒ᥆𝗍 ᑲᥲᥒ ᥲ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ.')
      await D.applyBan(u, cmd === 'ban')
      return say(app.tg, ctx.chatId, cmd === 'ban' ? `🚫 <code>${id}</code> ᥕᥲ𐑈 ᑲᥲᥒᥒᥱժ` : `✅ <code>${id}</code> ᥕᥲ𐑈 ᥙᥒᑲᥲᥒᥒᥱժ`)
    }
    case 'vip': case 'unvip': {
      if (!ctx.dev) return
      const u = DB.user(arg.replace(/\D/g, '')); if (!u) return say(app.tg, ctx.chatId, '❌ ᥙᥒƙᥒ᥆ᥕᥒ ᥙ᥉ᥱꭇ.')
      u.vip = cmd === 'vip'; DB.save(); DB.log('vip', `${cmd} ${u.id}`)
      return say(app.tg, ctx.chatId, u.vip ? `💎 <code>${u.id}</code> 𝗂𐑈 ᥒ᥆ᥕ ᥎𝗂ρ` : `ℹ️ ᥎𝗂ρ ᥕᥲ𐑈 ꭇᥱm᥆᥎ᥱժ 𝖿ꭇ᥆m <code>${u.id}</code>`)
    }
    default:
      if (cmd) return // أمر غير معروف: تجاهل
      if (m.chat.type === 'private' && text) return U.home(ctx) // أي نص → القائمة
  }
}

/* ───────────── الأزرار ───────────── */
async function onCallback(q) {
  if (!q.message || !q.from || q.from.is_bot) return
  const uid = String(q.from.id), user = DB.ensureUser(q.from)
  const msg = { message_id: q.message.message_id, photo: !!q.message.photo }
  const ctx = { tg: app.tg, chatId: q.message.chat.id, uid, user, from: q.from, q, msg, dev: isDev(uid) }
  const [act, a1, a2] = String(q.data || '').split(':')
  if (user.banned && !ctx.dev) { await toast(app.tg, q, '🚫 ᥡ᥆ᥙ ᥲꭇᥱ ᑲᥲᥒᥒᥱժ', true); return }

  if (act === 'lang') {
    if (a1 === 'en' || a1 === 'ar') { I18N.set(uid, a1); user.lang = a1; await toast(app.tg, q, a1 === 'ar' ? '✅ تم اختيار العربية' : '✅ English selected'); return U.home(ctx, a2 === '1') }
    await toast(app.tg, q, ''); return langPicker(ctx, false)
  }

  // الاشتراك الإجباري على كل الأزرار (عدا زر التحقق نفسه)
  if (!ctx.dev && act !== 'chk' && await U.subGate(ctx)) return toast(app.tg, q, '📢 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱ 𝗍᥆ 𝗍һᥱ ᥴһᥲᥒᥒᥱᥣ 𝖿𝗂ꭇ᥉𝗍', true)

  // نردّ على الضغطة فورا (إلا التي تعرض تنبيها خاصا)
  const quiet = new Set(['noop'])
  if (quiet.has(act)) return toast(app.tg, q, '')
  const answerLater = new Set(['chk', 'bs', 'br', 'brs', 'd_ub', 'd_uv', 'd_ul', 'd_t', 'd_fsclr', 'd_bak', 'd_clean', 'd_rst!', 'd_bcgo', 'd_bcno', 'bdel!', 'new'])
  if (!answerLater.has(act)) await toast(app.tg, q, '')

  switch (act) {
    case 'home': clearState(uid); return U.home(ctx)
    case 'chk': { if (await U.subGate(ctx, true)) return toast(app.tg, q, '❌ ᥡ᥆ᥙ һᥲ᥎ᥱ ᥒ᥆𝗍 ᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱժ ᥡᥱ𝗍', true); await toast(app.tg, q, '✅ ᥎ᥱꭇ𝗂𝖿𝗂ᥱժ'); return U.home(ctx, true) }
    case 'inst': return U.beginInstall(ctx)
    case 'cancel': return U.cancelFlow(ctx)
    case 'new': return U.newCode(ctx, a1)
    case 'bots': return U.myBots(ctx, Number(a1) || 0)
    case 'bot': return U.botPanel(ctx, a1)
    case 'bs': case 'br': case 'brs': return U.botAction(ctx, act, a1)
    case 'bdel': return U.confirmDelete(ctx, a1)
    case 'bdel!': return U.doDelete(ctx, a1)
    case 'bren': return U.askRename(ctx, a1)
    case 'blink': return U.confirmRelink(ctx, a1)
    case 'blink!': return U.doRelink(ctx, a1)
    case 'acc': return U.account(ctx)
    case 'ref': return U.referral(ctx)
    case 'stat': return U.status(ctx)
    case 'help': return U.help(ctx)
  }
  if (!act.startsWith('d')) return
  if (!ctx.dev) return toast(app.tg, q, '⛔ ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥆ᥒᥣᥡ', true)
  switch (act) {
    case 'd': clearState(uid); return D.panel(ctx)
    case 'd_stats': return D.stats(ctx)
    case 'd_users': return D.usersList(ctx, Number(a1) || 0)
    case 'd_u': return D.userCard(ctx, a1)
    case 'd_ub': case 'd_uv': case 'd_ul': return D.userAct(ctx, act.slice(2) === 'ub' ? 'ub' : act === 'd_uv' ? 'uv' : 'ul', a1, a2)
    case 'd_bots': return D.botsList(ctx, Number(a1) || 0)
    case 'd_ban': return D.askId(ctx, 'ban')
    case 'd_unban': return D.askId(ctx, 'unban')
    case 'd_bc': return D.askBroadcast(ctx)
    case 'd_bcgo': return D.broadcastGo(ctx)
    case 'd_bcno': return D.broadcastNo(ctx)
    case 'd_set': return D.settings(ctx)
    case 'd_t': return D.toggleSetting(ctx, a1)
    case 'd_fs': return D.askChannels(ctx)
    case 'd_fsclr': return D.clearChannels(ctx)
    case 'd_log': return D.logs(ctx)
    case 'd_bak': return D.backup(ctx)
    case 'd_clean': return D.clean(ctx)
    case 'd_rst': return D.askRestart(ctx)
    case 'd_rst!': return D.doRestart(ctx)
  }
}

async function dispatch(u) {
  if (u.message) {
    const uid = String(u.message.from?.id || 0)
    if (!isDev(uid) && flooded(uid)) return
    return queue(uid, () => onMessage(u.message))
  }
  if (u.callback_query) {
    const uid = String(u.callback_query.from?.id || 0)
    if (!isDev(uid) && flooded(uid)) return toast(app.tg, u.callback_query, '⏳ ᥉ᥣ᥆ᥕ ժ᥆ᥕᥒ ᥲ ᥣ𝗂𝗍𝗍ᥣᥱ')
    return queue(uid, () => onCallback(u.callback_query))
  }
  if (u.my_chat_member?.chat?.type === 'private') {
    const blocked = ['kicked', 'left'].includes(u.my_chat_member.new_chat_member?.status)
    const usr = DB.user(u.my_chat_member.from.id); if (usr) { usr.blocked = blocked; DB.save() }
  }
}

/* ───────────── التشغيل ───────────── */
let tg = null
export async function startTelegram() {
  if (process.env.VEX_ROLE === 'worker') { if (process.env.VEX_WORKER_PULL) startWorkerPull(); else startWorker(); return null }
  const c = cfg()
  if (!c.enabled) return null
  if (!c.token) { console.log(tag, chalk.yellow('𝗍һᥱ 𝗍᥆ƙᥱᥒ 𝗂𐑈 ᥒ᥆𝗍 ᥉ᥱ𝗍 (𝗀ᥣ᥆ᑲᥲᥣ.𝗍ᥱᥣᥱ𝗀ꭇᥲm.𝗍᥆ƙᥱᥒ ᥆ꭇ 𝗍ᥱᥣᥱ𝗀ꭇᥲm_𝗍᥆ƙᥱᥒ) — 𝗍һᥱ 𝗍ᥱᥣᥱ𝗀ꭇᥲm ᑲ᥆𝗍 𝗂𐑈 ᥉𝗍᥆ρρᥱժ.')); return null }
  if (tg) return tg
  DB.load()
  app.wa = WA
  app.tg = tg = new Tg(c.token, { base: c.apiBase, log: console })
  try { app.me = await tg.call('getMe') }
  catch (e) { console.error(tag, chalk.red('𝖿ᥲ𝗂ᥣᥱժ 𝗍᥆ ᥴ᥆ᥒᥒᥱᥴ𝗍 𝗍᥆ 𝗍ᥱᥣᥱ𝗀ꭇᥲm (ᥴһᥱᥴƙ 𝗍һᥱ 𝗍᥆ƙᥱᥒ):'), e.message); tg = null; app.tg = null; return null }

  U.wireEvents()
  CL.start()
  if (process.env.VEX_SUPBOT !== '0') startSupbot()
  const userCmds = [['lang', 'Language / اللغة'], ['start', 'Main menu'], ['new', 'Install a new bot'], ['bots', 'My bots'], ['ref', 'Invite friends'], ['help', 'Help'], ['id', 'My id'], ['cancel', 'Cancel']]
  tg.call('setMyCommands', { commands: userCmds.map(([command, description]) => ({ command, description })) }).catch(() => {})
  tg.call('setMyCommands', { language_code: 'ar', commands: [['lang', 'اللغة / Language'], ['start', 'القائمة الرئيسية'], ['new', 'تنصيب بوت جديد'], ['bots', 'بوتاتي'], ['ref', 'ادعُ أصدقاءك'], ['help', 'مساعدة'], ['id', 'معرّفي'], ['cancel', 'إلغاء']].map(([command, description]) => ({ command, description })) }).catch(() => {})
  for (const d of c.developers) tg.call('setMyCommands', { scope: { type: 'chat', chat_id: Number(d) }, commands: [...userCmds, ['panel', 'Control panel'], ['stats', 'Stats'], ['broadcast', 'Broadcast']].map(([command, description]) => ({ command, description })) }).catch(() => {})

  tg.start(dispatch)

  // نسخة احتياطية تلقائية كل ٢٤ ساعة تُرسل للمطورين
  setInterval(() => {
    DB.save(true)
    for (const d of cfg().developers) tg?.call('sendDocument', { chat_id: d, document: { file: DB.file, name: `backup-${new Date().toISOString().slice(0, 10)}.json` }, caption: '💾 ᥲᥙ𝗍᥆mᥲ𝗍𝗂ᥴ ժᥲ𝗂ᥣᥡ ᑲᥲᥴƙᥙρ' }).catch(() => {})
  }, 24 * 3600_000).unref?.()

  // مراقب الانقطاع: تنبيه المالك إذا انقطع بوته أكثر من ١٠ دقائق (مرة واحدة لكل انقطاع)
  const downSince = new Map()
  setInterval(() => {
    for (const b of Object.values(DB.get().bots)) {
      const n = b.number
      if (app.wa.isOnline(n)) { downSince.delete(n); if (b.alerted) { b.alerted = false; DB.save() } continue }
      if (app.wa.isStopped(n) || app.pending.has(n)) { downSince.delete(n); continue }
      if (!downSince.has(n)) downSince.set(n, Date.now())
      if (!b.alerted && Date.now() - downSince.get(n) > 10 * 60_000) {
        b.alerted = true; DB.save()
        say(app.tg, b.owner, `⚠️ <b>ᥡ᥆ᥙꭇ ᑲ᥆𝗍 𝗂𐑈 ժ𝗂᥉ᥴ᥆ᥒᥒᥱᥴ𝗍ᥱժ</b>\n📞 <code>+${n}</code>\n\n𝗍ꭇᥡ ᥉𝗍ᥲꭇ𝗍𝗂ᥒ𝗀 𝗂𝗍 ᥆ꭇ ꭇᥱ-ρᥲ𝗂ꭇ𝗂ᥒ𝗀 𝗂𝗍.`, [[B.cb('⚙️ mᥲᥒᥲ𝗀ᥱ 𝗍һᥱ ᑲ᥆𝗍', `bot:${n}`, 'primary')]]).catch(() => {})
      }
    }
  }, 60_000).unref?.()

  console.log(tag, chalk.greenBright(`𝗍һᥱ 𝗂ᥒ᥉𝗍ᥲᥣᥣ ᑲ᥆𝗍 𝗂𐑈 ꭇᥙᥒᥒ𝗂ᥒ𝗀: @${app.me.username}`))
  return tg
}
export function stopTelegram() { tg?.stop(); tg = null }


export const _internal = { DB, U, D, APP }
