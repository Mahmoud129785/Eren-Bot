import './deps-guard.mjs'
// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./core/eren-follow.js').then((m) => m.followSoon('index.js')).catch(() => {}) } catch {}
import { normalizePhone, PHONE_ERROR } from './core/phone.js'
import { attachAutoReact } from './core/autoreact.js'
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1'
import './core/env.js'
import './core/baileys-compat.js'
import './core/soso-compat.js'
import { logError } from './core/errlog.js'
// الأخطاء تُسجَّل في logs/errors.log بدل الكونسول (DEBUG_ERRORS=true لعرضها)
console.error = (...a) => logError('console.error', ...a)
console.warn = (...a) => logError('console.warn', ...a)
process.on('uncaughtException', (e) => logError('uncaughtException', e))
process.on('unhandledRejection', (e) => logError('unhandledRejection', e))
import os from 'os'
import './settings.js'
import './config.js'
import './core/channel.js';
import { followAll } from './core/eren-follow.js'
import './plugins/_allfake.js'
import cfonts from 'cfonts'
import { format } from 'util'
import { createRequire } from 'module'
import { fileURLToPath, pathToFileURL } from 'url'
import { platform } from 'process'
import * as ws from 'ws'
import fs, { readdirSync, statSync, unlinkSync, existsSync, mkdirSync, readFileSync, watch } from 'fs';
import yargs from 'yargs'
import { spawn } from 'child_process';
import lodash from 'lodash'
import chalk from 'chalk'
import syntaxerror from 'syntax-error'
import './plugins/sockets-serbot.js';
import { startWeb } from './core/web.js'
import pino from 'pino'
import Pino from 'pino'
import path, { join } from 'path';
import { Boom } from '@hapi/boom'
import { makeWASocket, protoType, serialize } from './core/simple.js'
import { Low, JSONFile } from 'lowdb'
import store from './core/store.js'
import * as J from './core/jid.js'
const { proto } = (await import('@whiskeysockets/baileys')).default
import pkg from 'google-libphonenumber'
const { PhoneNumberUtil } = pkg
const phoneUtil = PhoneNumberUtil.getInstance()
const { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, jidNormalizedUser } = await import('@whiskeysockets/baileys')
import readline from 'readline';
import NodeCache from 'node-cache'
const { CONNECTING } = ws
const { chain } = lodash
for (const d of ['./tmp','./media/menus']) { try { mkdirSync(d, { recursive: true }) } catch {} }
// موقع التنصيب بيفتح لوحده مع البوت (webInstall في Johan_Settings.js)
const PORT = process.env.SERVER_PORT || process.env.PORT || 3000
if (global.webInstall !== false) startWeb(PORT)

// ==================== قنوات البوت للإشتراك التلقائي ====================
global.ch = {
  ch1: '120363429822131088@newsletter',
  ch2: '120363432138383020@newsletter'
}

let { say } = cfonts
console.log(chalk.magentaBright('『 𝐉𝐎𝐇𝐀𝐍 𝐕𝐄𝐗𝐄𝐋 』'))

say('EREN BOT', {
  font: 'block',
  align: 'center',
  gradient: ['green', 'cyan']
})

console.log(chalk.cyan('๋𝆺🪽𝆺 ๋   E R E N   B O T   ๋𝆺🪽𝆺 ๋'))

say('MADE BY Johan', {
  font: 'console',
  align: 'center',
  colors: ['cyan', 'magenta', 'yellow']
})

protoType()
serialize()

global.__filename = function filename(pathURL = import.meta.url, rmPrefix = platform !== 'win32') {
  return rmPrefix ? /file:\/\/\//.test(pathURL) ? fileURLToPath(pathURL) : pathURL : pathToFileURL(pathURL).toString()
}
global.__dirname = function dirname(pathURL) {
  return path.dirname(global.__filename(pathURL, true))
}
global.__require = function require(dir = import.meta.url) {
  return createRequire(dir)
}
global.timestamp = { start: new Date() }
const __dirname = global.__dirname(import.meta.url)
global.opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse())
global.prefix = new RegExp('^[#!./-]')

global.db = new Low(new JSONFile('database.json'))
// نسخة البوت الحقيقية من package.json
try {
  const _pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))
  global.botVersion = _pkg.version
} catch { global.botVersion = '?' }
global.DATABASE = global.db
global.loadDatabase = async function loadDatabase() {
  if (global.db.READ) {
    return new Promise((resolve) => setInterval(async function () {
      if (!global.db.READ) {
        clearInterval(this)
        resolve(global.db.data == null ? global.loadDatabase() : global.db.data)
      }
    }, 1 * 1000))
  }
  if (global.db.data !== null) return
  global.db.READ = true
  await global.db.read().catch(e => logError('db-read', e))
  global.db.READ = null
  global.db.data = {
    users: {},
    chats: {},
    settings: {},
    lids: {},
    ...(global.db.data || {}),
  }
  J.bindDb(global.db)
  global.db.chain = chain(global.db.data)
}
loadDatabase()

// لو الجلسة مش مسجّلة (كود اتربط واتكتبش أو ربط فشل) نبدأ بمفاتيح نضيفة: مفيش 401 ومفيش لوب
// ⚠️ ممنوع نمسح الجلسة: creds.json ممكن يكون registered=false لحظياً (حفظ ناقص أو انقطاع) ومسحه بيضيّع ربط شغال
try {
  const _sd = String(global.sessions)
  const _cf = path.join(_sd, 'creds.json')
  if (fs.existsSync(_cf)) {
    const _c = JSON.parse(fs.readFileSync(_cf, 'utf8'))
    if (_c && !_c.registered) {
      const _bak = path.join(_sd, 'creds.backup.json')
      if (!fs.existsSync(_bak)) fs.copyFileSync(_cf, _bak)
      console.log(chalk.gray('⚠ الجلسة مش مسجّلة في creds.json — بكمل بيها زي ما هي (نسخة احتياطية: creds.backup.json)'))
    }
  }
} catch (e) { console.log('⚠ فحص الجلسة:', e?.message || e) }
const { state, saveState, saveCreds } = await useMultiFileAuthState(global.sessions)
const msgRetryCounterMap = new Map()
const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
// إصدار واتساب مثبّت — كان في طلب شبكة لجيتهاب في كل تشغيل (كان بيأخر الإقلاع)
const WA_VERSION = String(process.env.WA_VERSION || '2,3000,1043857760').split(',').map((v) => Number(v.trim())).filter(Boolean)
let version = WA_VERSION
try {
  const _lv = await fetchLatestBaileysVersion()
  if (_lv && Array.isArray(_lv.version) && _lv.version.length) version = _lv.version
} catch (e) { console.log('⚠ WA version fetch failed, using pinned', WA_VERSION) }
let phoneNumber = global.botNumber
const methodCode = !!phoneNumber || true // ✅ نجعل طريقة الكود إجبارية (بدون QR)
const MethodMobile = process.argv.includes("mobile")
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (texto) => new Promise((resolver) => rl.question(texto, resolver))

// perf: keep uploaded copies of the bot's own local images (assets/) for 3h so menus do not re-upload them on every command
const _mediaCache = new Map()
const _mediaCacheOk = (k) => String(k).includes('/assets/')
const mediaCacheStore = {
  get: (k) => { const e = _mediaCache.get(k); if (!e || e.exp < Date.now()) { _mediaCache.delete(k); return undefined } return e.v },
  set: (k, v) => { if (_mediaCacheOk(k)) _mediaCache.set(k, { v, exp: Date.now() + 3 * 3600e3 }) },
  del: (k) => { _mediaCache.delete(k) },
  flushAll: () => _mediaCache.clear()
}
const _prepCache = new Map()
global.prepLocalImage = async (conn, n) => {
  const { prepareWAMessageMedia, proto: P } = await import('@whiskeysockets/baileys')
  const hit = _prepCache.get(n)
  if (hit && hit.exp > Date.now()) return P.Message.decode(P.Message.encode(hit.v).finish())
  const v = await prepareWAMessageMedia({ image: { url: global.KIMG(n) } }, { upload: conn.waUploadToServer })
  _prepCache.set(n, { v, exp: Date.now() + 3 * 3600e3 })
  return v
}

console.info = () => {}
const connectionOptions = {
  logger: pino({ level: 'silent' }),
  printQRInTerminal: false, // ✅ QR معطل نهائياً
  browser: ["MacOs", "Safari"], // ✅ تم تغيير إعدادات المتصفح لحل مشكلة رمز الاقتران
  auth: {
    creds: state.creds,
    keys: makeCacheableSignalKeyStore(state.keys, Pino({ level: "fatal" }).child({ level: "fatal" })),
  },
  markOnlineOnConnect: false,
  mediaCache: mediaCacheStore,
  generateHighQualityLinkPreview: true,
  syncFullHistory: false,
  getMessage: async (key) => {
    try {
      let jid = jidNormalizedUser(key.remoteJid)
      let msg = await store.loadMessage(jid, key.id)
      return msg?.message || undefined
    } catch (error) {
      return undefined
    }
  },
  msgRetryCounterCache: msgRetryCounterCache || new Map(),
  userDevicesCache: userDevicesCache || new Map(),
  connectTimeoutMs: 60000,
  defaultQueryTimeoutMs: 60000,
  qrTimeout: 60000,
  cachedGroupMetadata: async (jid) => global.conn?.chats?.[jid]?.metadata,
  version: version,
  keepAliveIntervalMs: 55000,
  maxIdleTimeMs: 60000,
}
global.conn = makeWASocket(connectionOptions)
if (process.env.VEX_ROLE === 'worker') {   // سيرفر عامل: بدون رقم رئيسي، فقط جلسات التنصيب
  try { global.conn.ws.close() } catch {}
  const _u = { id: '0:0@s.whatsapp.net', jid: '0@s.whatsapp.net', name: 'worker' }
  try { Object.defineProperty(global.conn, 'user', { value: _u, configurable: true, writable: true }) } catch { global.conn.user = _u }
  global.ch = {}
}
conn.ev.on("creds.update", saveCreds)

// متغير لتخزين رقم الهاتف مؤقتاً
let pendingPhoneNumber = null
let pendingPhoneAttempts = []
let pairingCodePromise = null

let pairLoopActive = false
// كل رسالة تخص الربط لازم تبان في الكونسول — console.error محوّل لملف logs/errors.log
const pairSay = (...a) => { try { process.stdout.write(a.map((x) => String(x)).join(' ') + '\n') } catch {} }

// مفيش حد أقصى للمحاولات: بيفضل يحاول (طلب واحد في المرة، بفاصل متزايد) لحد ما كود حقيقي يطلع.
// المخرجات العادية = سطر واحد بس: Paring Code: XXXX-XXXX
function startPairLoop() {
  if (pairLoopActive) return
  pairLoopActive = true
  const _t0 = Date.now()
  let fails = 0
  let reported = false
  ;(async () => {
    try {
      while (pendingPhoneNumber) {
        const _live = global.conn || null
        try {
          if (_live?.authState?.creds?.registered) return
        } catch {}
        const list = (pendingPhoneAttempts.length ? pendingPhoneAttempts : [pendingPhoneNumber]).slice(0, 2)
        const phone = list[0]
        try {
          const sock = (global.conn && global.conn.ws && global.conn.ws.isOpen) ? global.conn : _live
          const raw = await sock.requestPairingCode(phone)
          const codeBot = String(raw ?? '')
          const _shown = codeBot.replace(/-/g, '').match(/.{1,4}/g)?.join('-') || codeBot
          if (!_shown) throw new Error('pairing call returned an empty code')
          try { fs.appendFileSync('logs/pair.log', `[${new Date().toISOString()}] CODE=${codeBot} number=${phone}\n`) } catch {}
          pendingPhoneNumber = null
          phoneNumber = `+${phone}` // نحفظ الشكل اللي نجح فعلاً
          try {
            fs.mkdirSync('data', { recursive: true })
            fs.writeFileSync('data/phone.json', JSON.stringify({ number: phone, at: new Date().toISOString() }, null, 2))
          } catch {}
          // سطر واحد بس، الكود بلون أمامي (ماجنتا)، مفيش أي سطر تاني
          pairSay(`Paring Code: ${chalk.magenta.bold(_shown)}`)
          return
        } catch (err) {
          fails += 1
          const _msg = String(err?.message || err)
          // سطر خطأ واحد فقط لو الفشل كمل دقايق، وبعدها بيكمل يحاول في صمت
          if (!reported && Date.now() - _t0 > 5 * 60 * 1000) {
            reported = true
            pairSay(`Paring Code: FAILED — ${_msg}`)
          }
          // باك أوف: ١٥ ثانية وبعدها بتزيد لحد دقيقتين — مفيش أي burst
          const wait = Math.min(15000 * Math.pow(1.6, Math.min(fails - 1, 4)), 120000)
          await new Promise((r) => setTimeout(r, wait))
          // لو السوكت اتقفل، بنجيب سوكت جديد قبل المحاولة اللي بعدها
          try { if (!(global.conn?.ws?.isOpen)) await global.reloadHandler?.(true) } catch {}
        }
      }
    } finally {
      pairLoopActive = false
    }
  })()
}

// ✅ طلب رقم الهاتف إذا لم توجد جلسة سابقة
if (!(process.env.VEX_ROLE === 'worker')) {
  if (!conn.authState.creds.registered) {
    let addNumber
    const _env = normalizePhone(phoneNumber || '')
    if (_env.ok) {
      // الرقم موجود في البيئة/BOT_NUMBER → طلب الكود فورًا بدون أي انتظار لإدخال
      addNumber = _env.number
      pendingPhoneAttempts = _env.attempts
      console.log(chalk.cyan.bold(`\n📱 BOT_NUMBER = +${addNumber} — بطلب كود الربط دلوقتي...`))
    } else if (!process.stdin.isTTY) {
      // مش TTY ومفيش رقم → بنكمّل عادي، مفيش أي انتظار
      console.log(chalk.yellow('\n⚠ مفيش BOT_NUMBER ولا جلسة محفوظة — الإقلاع بيكمّل، مش هستنى أي إدخال.'))
      console.log(chalk.gray('   حط رقمك في botNumber جوّه Johan_Settings.js (بكود الدولة بدون +) أو اكتبه هنا'))
      console.log(chalk.gray('   أو اكتب الرقم هنا لو الكونسول بيبعت إدخال (بسمع عليه من غير ما أوقف الإقلاع)\n'))
      // استماع سلبي لخط إدخال مكتوب (كونسول مش TTY): لو وصل رقم بنستخدمه فورًا
      try {
        process.stdin.setEncoding('utf8')
        let _buf = ''
        const _onData = (d) => {
          _buf += d
          if (!_buf.includes('\n')) return
          try { process.stdin.removeListener('data', _onData) } catch {}
          const norm = normalizePhone(_buf.trim())
          if (!norm.ok) { pairSay(chalk.yellow('⚠ الرقم اللي اتكتب مش صالح: ' + PHONE_ERROR)); return }
          pendingPhoneNumber = norm.number
          pendingPhoneAttempts = norm.attempts
          startPairLoop()
        }
        process.stdin.on('data', _onData)
        setTimeout(() => { try { process.stdin.removeListener('data', _onData) } catch {} }, 120000)
      } catch {}
    } else {
      // TTY حقيقي: برومبت عادي بدون أي حد زمني — بيستنى الرقم لحد ما يتكتب
      console.log(chalk.cyan.bold('\n📱 Enter your number WhatsApp :'))
      console.log(chalk.gray('   اكتب الرقم بكود الدولة (مثال: 201064519768) — أي صيغة تانية بتتنضف لوحدها\n'))
      if (phoneNumber) console.log(chalk.yellow('⚠ BOT_NUMBER مش رقم صالح — اكتب الرقم هنا'))
      while (!addNumber) {
        const typed = await question(chalk.yellow('› Number: '))
        const norm = normalizePhone(typed)
        if (norm.ok) { addNumber = norm.number; pendingPhoneAttempts = norm.attempts }
        else console.log(chalk.yellow(PHONE_ERROR))
      }
      if (addNumber) phoneNumber = `+${addNumber}`
      try { rl.close() } catch {}
    }
    pendingPhoneNumber = addNumber || null // تخزين الرقم للاستخدام لاحقاً
    if (pendingPhoneNumber && !conn.authState.creds.registered) {
      // إشارة الـ qr ممكن تكون جت قبل ما الرقم يتكتب — بنبدأ المحاولات فورًا بعد ما الرقم يبقى معروف
      setTimeout(() => startPairLoop(), 500)
    }
  } else {
    console.log(chalk.green.bold('✅ Existing session found. Connecting...\n'))
  }
}

// طلب كود الاقتران: محاولة واحدة بعد ما الاتصال يستقر + مسار الـqr زي الأصل
if (pendingPhoneNumber && !conn.authState.creds.registered) {
  const _plog = (m) => { try { fs.appendFileSync('logs/pair.log', `[${new Date().toISOString()}] ${m}\n`) } catch {} }
  _plog('prompt-done pending=' + pendingPhoneNumber)
}

conn.isInit = false
conn.well = false
conn.logger.info(`ᥱꭇᥱᥒ ᑲ᥆𝗍 by Johan Vexel\n`)
if (!opts['test']) {
  if (global.db) setInterval(async () => {
    if (global.db.data) await global.db.write()
    if (opts['autocleartmp'] && (global.support || {}).find) {
      const tmp = [os.tmpdir(), 'tmp']
      tmp.forEach((filename) => spawn('find', [filename, '-amin', '3', '-type', 'f', '-delete']))
    }
  }, 30 * 1000)
}

async function connectionUpdate(update) {
  if (process.env.VEX_ROLE === 'worker') return
  const { connection, lastDisconnect, isNewLogin, qr } = update
  global.stopped = connection
  if (isNewLogin) conn.isInit = true
  const code = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode
  if (code && code !== DisconnectReason.loggedOut && conn?.ws.socket == null) {
    await global.reloadHandler(true).catch(console.error)
    global.timestamp.connect = new Date()
  }
  if (global.db.data == null) loadDatabase()
  
  // اطلب الرمز بعد تثبيت المستمع؛ مكتبة Baileys تنتظر اكتمال handshake.
  if (qr && pendingPhoneNumber && !conn.authState.creds.registered) {
    startPairLoop()
  }
  
  if (connection === "open") {
    const userJid = jidNormalizedUser(conn.user.id)
    J.learnPair(conn.user?.lid, conn.user?.id)
    const userName = conn.user.name || conn.user.verifiedName || "Unknown"
    const botNumber = conn.user.id.split(':')[0]
    const chatCount = Object.keys(conn.chats).length || 0
    
    await joinChannels(conn)
    
    // ✅ طباعة مربع المعلومات المطلوب
    console.log(chalk.hex('#FFA500').bold('\n┌───────────────────────────────────┐'))
    console.log(chalk.hex('#FFA500').bold('│') + chalk.green.bold('       ✅ The bot is attached       ') + chalk.hex('#FFA500').bold('│'))
    console.log(chalk.hex('#FFA500').bold('├───────────────────────────────────┤'))
    console.log(chalk.hex('#FFA500').bold('│') + chalk.white.bold(` Name    : `) + chalk.cyan(userName.padEnd(28)) + chalk.hex('#FFA500').bold('│'))
    console.log(chalk.hex('#FFA500').bold('│') + chalk.white.bold(` Number  : `) + chalk.cyan(botNumber.padEnd(28)) + chalk.hex('#FFA500').bold('│'))
    console.log(chalk.hex('#FFA500').bold('│') + chalk.white.bold(` History : `) + chalk.cyan(chatCount.toString().padEnd(28)) + chalk.hex('#FFA500').bold('│'))
    console.log(chalk.hex('#FFA500').bold('├───────────────────────────────────┤'))
    console.log(chalk.hex('#FFA500').bold('│') + chalk.magentaBright.bold('    ᥱꭇᥱᥒ ᑲ᥆𝗍  ·  JOHAN VEXEL   ') + chalk.hex('#FFA500').bold('│'))
    console.log(chalk.hex('#FFA500').bold('└───────────────────────────────────┘\n'))
  }
  
  let reason = new Boom(lastDisconnect?.error)?.output?.statusCode
  if (connection === "open") global.__reconnectTries = 0
  if (connection === "close") {
    const fatal = reason === 401 || reason === DisconnectReason.loggedOut
    if (fatal) {
      console.log(chalk.red(`→ (${code || reason}) › الجلسة اتقفلت من واتساب (تسجيل خروج). مش بحاول أربط من نفسي — محتاجة كود ربط جديد.`))
      return
    }
    global.__reconnectTries = (global.__reconnectTries || 0) + 1
    const wait = Math.min(60000, 2000 * Math.pow(2, Math.min(global.__reconnectTries - 1, 5)))
    console.log(chalk.yellow(`→ (${code || reason || '?'}) › الاتصال اتقطع — إعادة محاولة رقم ${global.__reconnectTries} بعد ${Math.round(wait / 1000)} ثانية`))
    setTimeout(() => { global.reloadHandler(true).catch(console.error) }, wait)
  }
}
let isInit = true
let handler = await import('./handler.js')
let _reloading = false
let _lastReloadAt = 0
const _reloadImpl = async function (restatConn) {
  try {
    const Handler = await import('./handler.js').catch(console.error)
    if (Object.keys(Handler || {}).length) handler = Handler
  } catch (e) {
    console.error(e)
  }
  if (restatConn) {
    const oldChats = global.conn.chats
    try {
      conn.ev.removeAllListeners()
    } catch { }
    try {
      global.conn.ws.close()
    } catch { }
    global.conn = makeWASocket(connectionOptions, { chats: oldChats })
    isInit = true
  }
  if (!isInit) {
    conn.ev.off('messages.upsert', conn.handler)
    conn.ev.off('connection.update', conn.connectionUpdate)
    conn.ev.off('creds.update', conn.credsUpdate)
    if (conn.callHandler) conn.ev.off('call', conn.callHandler)
  }

  conn.handler = handler.handler.bind(global.conn)
  
  conn.connectionUpdate = connectionUpdate.bind(global.conn)
  conn.credsUpdate = saveCreds.bind(global.conn, true)
  conn.callHandler = handler.callUpdate ? handler.callUpdate.bind(global.conn) : null
  const currentDateTime = new Date()
  const messageDateTime = new Date(conn.ev)
  if (currentDateTime >= messageDateTime) {
    const chats = Object.entries(conn.chats).filter(([jid, chat]) => !jid.endsWith('@g.us') && chat.isChats).map((v) => v[0])
  } else {
    const chats = Object.entries(conn.chats).filter(([jid, chat]) => !jid.endsWith('@g.us') && chat.isChats).map((v) => v[0])
  }
  conn.ev.on('messages.upsert', conn.handler)
  conn.ev.on('connection.update', conn.connectionUpdate)
  conn.ev.on('creds.update', conn.credsUpdate)
  if (conn.callHandler) conn.ev.on('call', conn.callHandler)
  attachAutoReact(conn)
  isInit = false
  return true
}

global.reloadHandler = async function (restatConn) {
  if (_reloading) return false
  if (Date.now() - _lastReloadAt < 5000) return false
  _reloading = true
  _lastReloadAt = Date.now()
  try {
    return await _reloadImpl(restatConn)
  } finally {
    _reloading = false
  }
}


global.rutaJadiBot = join(__dirname, `./${jadi}`)
if (global.yukiJadibts) {
  if (!existsSync(global.rutaJadiBot)) {
    mkdirSync(global.rutaJadiBot, { recursive: true })
    console.log(chalk.bold.cyan(`ꕥ المجلد: ${jadi} اتعمل بنجاح.`))
  } else {
    console.log(chalk.bold.cyan(`ꕥ المجلد: ${jadi} ya está creada.`))
  }
  const readRutaJadiBot = readdirSync(rutaJadiBot)
  if (readRutaJadiBot.length > 0) {
    const creds = 'creds.json'
    for (const gjbts of readRutaJadiBot) {
      const botPath = join(rutaJadiBot, gjbts)
      if (existsSync(botPath) && statSync(botPath).isDirectory()) {
        const readBotPath = readdirSync(botPath)
        if (readBotPath.includes(creds)) {
          import('./plugins/sockets-serbot.js').then(({ freddyJadiBot }) => freddyJadiBot({ pathfreddyJadiBot: botPath, m: null, conn, args: [], usedPrefix: '/', command: 'serbot' })).catch(e => logError('serbot-restore', e))
        }
      }
    }
  }
}

const pluginFolder = global.__dirname(join(__dirname, './plugins/index'))
const pluginFilter = (filename) => /\.js$/.test(filename)
global.plugins = {}
async function filesInit() {
  for (const filename of readdirSync(pluginFolder).filter(pluginFilter)) {
    try {
      const file = global.__filename(join(pluginFolder, filename))
      const module = await import(file)
      const _mod = module.default || module
      if (_mod && Array.isArray(_mod.commands)) {
        const _sec = _mod.section ? ['section' + _mod.section] : []
        _mod.commands.forEach((entry, _i) => {
          const fn = async function (m, extra = {}) {
            const conn = this
            const prefix = extra.usedPrefix || global.prefix || '.'
            const raw = String(extra.text ?? '')
            const ctx = {
              m, conn, chat: m.chat, sender: m.sender, prefix, usedPrefix: prefix,
              command: extra.command || '', text: raw.trim(), args: extra.args || [],
              quoted: m.quoted, isGroup: m.isGroup,
              isOwner: extra.isOwner, isROwner: extra.isROwner, isAdmin: extra.isAdmin,
              isBotAdmin: extra.isBotAdmin, isPrems: extra.isPrems,
              reply: (t, opts) => conn.reply(m.chat, t, m, opts || {}),
              react: (e) => conn.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {}),
              send: (content, opts) => conn.sendMessage(m.chat, content, opts || { quoted: m }),
              mediaBuffer: async () => { const q = m.quoted || m; return (q && typeof q.download === 'function') ? await q.download() : null },
              sticker: (buf, opts) => conn.sendMessage(m.chat, { sticker: buf }, opts || { quoted: m }),
              img: (src, opts) => conn.sendMessage(m.chat, typeof src === 'string' ? { image: { url: src } } : { image: src }, opts || { quoted: m }),
            }
            return entry.run(ctx)
          }
          fn.command = entry.command
          fn.tags = [...(entry.tags || []), ..._sec]
          fn.desc = entry.desc || ''
          fn.help = entry.help || []
          global.plugins[filename + '#' + _i] = fn
        })
      } else {
        global.plugins[filename] = _mod
      }
    } catch (e) {
      conn.logger.error(e)
      delete global.plugins[filename]
    }
  }
}
filesInit().then((_) => Object.keys(global.plugins)).catch(console.error)
global.reload = async (_ev, filename) => {
  if (pluginFilter(filename)) {
    const dir = global.__filename(join(pluginFolder, filename), true)
    // ملف اتشال أو لسه مش موجود: نمسحه من السجل ونخرج بدل ما readFileSync يرمي ENOENT
    if (!existsSync(dir)) {
      if (filename in global.plugins) delete global.plugins[filename]
      conn.logger.warn(`deleted plugin - '${filename}'`)
      return
    }
    if (filename in global.plugins) {
      if (existsSync(dir)) conn.logger.info(` updated plugin - '${filename}'`)
      else {
        conn.logger.warn(`deleted plugin - '${filename}'`)
        return delete global.plugins[filename]
      }
    } else conn.logger.info(`new plugin - '${filename}'`)
    const err = syntaxerror(readFileSync(dir), filename, {
      sourceType: 'module',
      allowAwaitOutsideFunction: true,
    })
    if (err) conn.logger.error(`syntax error while loading '${filename}'\n${format(err)}`)
    else {
      try {
        const module = (await import(`${global.__filename(dir)}?update=${Date.now()}`))
        const _mod = module.default || module
      if (_mod && Array.isArray(_mod.commands)) {
        const _sec = _mod.section ? ['section' + _mod.section] : []
        _mod.commands.forEach((entry, _i) => {
          const fn = async function (m, extra = {}) {
            const conn = this
            const prefix = extra.usedPrefix || global.prefix || '.'
            const raw = String(extra.text ?? '')
            const ctx = {
              m, conn, chat: m.chat, sender: m.sender, prefix, usedPrefix: prefix,
              command: extra.command || '', text: raw.trim(), args: extra.args || [],
              quoted: m.quoted, isGroup: m.isGroup,
              isOwner: extra.isOwner, isROwner: extra.isROwner, isAdmin: extra.isAdmin,
              isBotAdmin: extra.isBotAdmin, isPrems: extra.isPrems,
              reply: (t, opts) => conn.reply(m.chat, t, m, opts || {}),
              react: (e) => conn.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {}),
              send: (content, opts) => conn.sendMessage(m.chat, content, opts || { quoted: m }),
              mediaBuffer: async () => { const q = m.quoted || m; return (q && typeof q.download === 'function') ? await q.download() : null },
              sticker: (buf, opts) => conn.sendMessage(m.chat, { sticker: buf }, opts || { quoted: m }),
              img: (src, opts) => conn.sendMessage(m.chat, typeof src === 'string' ? { image: { url: src } } : { image: src }, opts || { quoted: m }),
            }
            return entry.run(ctx)
          }
          fn.command = entry.command
          fn.tags = [...(entry.tags || []), ..._sec]
          fn.desc = entry.desc || ''
          fn.help = entry.help || []
          global.plugins[filename + '#' + _i] = fn
        })
      } else {
        global.plugins[filename] = _mod
      }
      } catch (e) {
        conn.logger.error(`error require plugin '${filename}\n${format(e)}'`)
      } finally {
        global.plugins = Object.fromEntries(Object.entries(global.plugins).sort(([a], [b]) => a.localeCompare(b)))
      }
    }
  }
}
Object.freeze(global.reload)
watch(pluginFolder, global.reload)
await global.reloadHandler()

// ==================== 🤖 بوت تنصيب تيليجرام ====================
if (global.tgInstaller === true) import('./telegram/embedded.js').then((m) => m.startTelegram()).catch((e) => console.error('[TG-INSTALLER]', e))
async function _quickTest() {
  const test = await Promise.all([
    spawn('ffmpeg'),
    spawn('ffprobe'),
    spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-filter_complex', 'color', '-frames:v', '1', '-f', 'webp', '-']),
    spawn('convert'),
    spawn('magick'),
    spawn('gm'),
    spawn('find', ['--version']),
  ].map((p) => {
    return Promise.race([
      new Promise((resolve) => {
        p.on('close', (code) => {
          resolve(code !== 127)
        })
      }),
      new Promise((resolve) => {
        p.on('error', (_) => resolve(false))
      })
    ])
  }))
  const [ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find] = test
  const s = global.support = { ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find }
  Object.freeze(global.support)
}
setInterval(async () => {
  const tmpDir = join(__dirname, 'tmp')
  try {
    const filenames = readdirSync(tmpDir)
    filenames.forEach(file => {
      const filePath = join(tmpDir, file)
      unlinkSync(filePath)
    })
  } catch {
  }
}, 30 * 1000)
_quickTest().catch(console.error)
async function isValidPhoneNumber(number) {
  try {
    number = number.replace(/\s+/g, '')
    if (number.startsWith('+521')) {
      number = number.replace('+521', '+52')
    } else if (number.startsWith('+52') && number[4] === '1') {
      number = number.replace('+52 1', '+52')
    }
    const parsedNumber = phoneUtil.parseAndKeepRawInput(number)
    return phoneUtil.isValidNumber(parsedNumber)
  } catch (error) {
    return false
  }
}

async function joinChannels(sock) {
  // المتابعة بتاعت قناة Johan + قنوات الإعدادات — core/eren-follow.js
  try { return await followAll(sock, { source: 'main' }) }
  catch (e) { console.error('[follow] main ::', e?.message || e) }
}
