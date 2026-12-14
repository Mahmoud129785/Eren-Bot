import { createRequire } from 'module'
import fs from 'fs'
import net from 'net'
import path from 'path'
import { fileURLToPath } from 'url'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

const TG_API_ID = '35492874'
const TG_API_HASH = '6fa106cd1f7b0da34659f61551d36830'
const TG_PHONE = '+201064519768'

const DATA_DIR = path.join(__dirname, '../data')
const TG_LOG = path.join(__dirname, '../logs/telegram.log')
const SESSION_FILE = path.join(DATA_DIR, 'tg-session.json')
const BOT_USER = 'REZ_NUMX1_BOT'
const STATE_TTL = 30 * 60 * 1000
const OTP_WAIT = 10 * 60 * 1000

const SEP = '━━━━━━━━━━━━━━━━━━━━━━'
const E = '🪽'
const L = (t, e = E) => `*${e} ${t}*`
const KV = (k, v, e = E) => `*${e} ${k}:* ${v}`
const Q = t => `> ${t}`
const box = (...l) => [SEP, ...l, SEP].join('\n')
const rowTitle = t => { const p = String(t).replace(/\u0640/g, ''); return p.length <= 20 ? `${t}` : `${p.slice(0, 18)}…` }

if (!global.__tg) global.__tg = { client: null, ready: false, login: null, peer: null, monitors: new Map(), flows: new Map() }
const S = global.__tg

const sleep = ms => new Promise(r => setTimeout(r, ms))
const withTimeout = (p, ms, label = 'timeout') => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(label)), ms))])
const latin = s => (s || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776)

let lib = null
function loadLib() {
  if (lib) return lib
  try {
    const t = require('telegram')
    lib = {
      TelegramClient: t.TelegramClient, Api: t.Api,
      StringSession: require('telegram/sessions/index.js').StringSession,
      NewMessage: require('telegram/events/index.js').NewMessage,
      Logger: require('telegram/extensions/Logger.js').Logger,
    }
    return lib
  } catch (e) { console.error('[tg-lib]', e); return null }
}

function cfg() {
  const g = global.tg || {}
  const apiId = parseInt(TG_API_ID || '35492874' || g.apiId || 0)
  const apiHash = String(TG_API_HASH || '6fa106cd1f7b0da34659f61551d36830' || g.apiHash || '').trim()
  let phone = String(TG_PHONE || process.env.TG_PHONE || g.phone || '').replace(/[^\d+]/g, '')
  if (phone && phone[0] !== '+') phone = '+' + phone
  return { apiId, apiHash, phone }
}
const cfgProblems = () => {
  const c = cfg(), p = []
  if (!c.apiId) p.push('TG_API_ID')
  if (!/^[0-9a-f]{32}$/i.test(c.apiHash)) p.push('TG_API_HASH')
  if (!/^\+\d{8,15}$/.test(c.phone)) p.push('TG_PHONE')
  return p
}

const loadSession = () => { try { return fs.existsSync(SESSION_FILE) ? (JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8')).session || '') : '' } catch (e) { return '' } }
;

const tcpOk = (host, port, ms = 5000) => new Promise(res => {
  const sock = net.connect({ host, port })
  const t = setTimeout(() => { sock.destroy(); res(false) }, ms)
  sock.on('connect', () => { clearTimeout(t); sock.destroy(); res(true) })
  sock.on('error', () => { clearTimeout(t); res(false) })
})
;
;

function makeLogger() {
  const { Logger } = loadLib()
  try {
    class FileLogger extends Logger {
      _log(level, message) {
        try {
          const dir = path.dirname(TG_LOG)
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
          try { if (fs.statSync(TG_LOG).size > 1024 * 1024) fs.renameSync(TG_LOG, TG_LOG + '.old') } catch (e) { }
          fs.appendFileSync(TG_LOG, `[${new Date().toISOString()}] [${level}] ${String(message).slice(0, 400)}\n`)
        } catch (e) { }
      }
    }
    return new FileLogger('info')
  } catch (e) { return new Logger('none') }
}
const tgLog = (m) => { try { const dir = path.dirname(TG_LOG); if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(TG_LOG, `[${new Date().toISOString()}] [plugin] ${m}\n`) } catch (e) { } }

;

async function connectClient(sessionStr) {
  const { TelegramClient, StringSession, Api } = loadLib()
  const { apiId, apiHash } = cfg()
  S.routeLog = []
  let lastErr

  for (const useWSS of [false, true]) {
    const client = new TelegramClient(new StringSession(sessionStr), apiId, apiHash, {
      connectionRetries: 2,
      useWSS: useWSS,
      baseLogger: makeLogger()
    })

    try {
      await withTimeout(client.connect(), 20000, 'معرفنــاش نتوصّــل')
      if (Api.help && Api.help.GetConfig) await withTimeout(client.invoke(new Api.help.GetConfig()), 15000, 'الاتصــال مفتــوح بس تلجرام مش بيرد')
      S.route = 'direct'
      tgLog(`connected via direct${useWSS ? ' WSS' : ''}`)
      S.routeLog.push(`مباشر${useWSS ? ' WSS' : ''}: نجح`)
      return client
    } catch (e) {
      lastErr = e
      S.routeLog.push(`مباشـــر${useWSS ? ' WSS' : ''}: ${String(e.message || e).slice(0, 70)}`)
      try { await client.disconnect() } catch (e2) { }
    }
  }

  const err = new Error(`تعذر الاتصال بتيليجرام - ${S.routeLog.join(' | ')}`)
  err.cause = lastErr
  throw err
}

async function initClient() {
  if (S.client && S.ready) return true
  if (!loadLib() || cfgProblems().length) return false
  const session = loadSession()
  if (!session) return false
  try {
    S.client = await connectClient(session)
    S.ready = await S.client.isUserAuthorized()
    S.peer = null
    return S.ready
  } catch (e) { console.error('[tg-init]', e); return false }
}

async function botPeer() { if (!S.peer) S.peer = await S.client.getInputEntity(BOT_USER); return S.peer }

function buttonsOf(msg) {
  if (!msg || !msg.replyMarkup || !msg.replyMarkup.rows) return []
  return msg.replyMarkup.rows.flatMap(r => r.buttons).filter(b => b.text && b.data)
    .map(b => ({ text: b.text.trim(), data64: Buffer.from(b.data).toString('base64') }))
    .filter(b => !b.text.includes('ᑲᥲᥴƙ') && !/back|🪽/i.test(b.text))
}

async function click(msgId, data64) {
  const { Api } = loadLib()
  try { await S.client.invoke(new Api.messages.GetBotCallbackAnswer({ peer: await botPeer(), msgId, data: Buffer.from(data64, 'base64') })) }
  catch (e) { if (/TIMEOUT/.test((e && e.message) || '')) return; throw e }
}

function waitBotMsg(afterId, ms = 8000) {
  const { NewMessage } = loadLib()
  return new Promise(resolve => {
    const ev = new NewMessage({})
    let timer
    const onMsg = async (event) => {
      try {
        const msg = event.message
        if (!msg || msg.out || msg.id <= afterId) return
        const sender = await msg.getSender().catch(() => null)
        if (!sender || !sender.username || sender.username.toLowerCase() !== BOT_USER.toLowerCase()) return
        clearTimeout(timer); S.client.removeEventHandler(onMsg, ev); resolve(msg)
      } catch (e) { }
    }
    S.client.addEventHandler(onMsg, ev)
    timer = setTimeout(() => { S.client.removeEventHandler(onMsg, ev); resolve(null) }, ms)
  })
}

async function waitChange(msgId, textBefore, ms = 10000) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    await sleep(150)
    try {
      const msgs = await S.client.getMessages(BOT_USER, { limit: 3 })
      const fresh = msgs.find(m => !m.out && m.id > msgId)
      if (fresh) return fresh
      const edited = msgs.find(m => !m.out && m.id === msgId && m.message !== textBefore)
      if (edited) return edited
    } catch (e) { }
  }
  return null
}

async function getLatestBotMsg() {
  const msgs = await S.client.getMessages(BOT_USER, { limit: 1 })
  return msgs && msgs[0] ? msgs[0] : null
}

const phoneOf = (t = '') => {
  const matches = t.match(/(?:\+|00)\d{7,15}/g)
  if (matches) return matches[0]
  const match = t.match(/\b\d{9,15}\b/)
  return match ? match[0] : null
}

const otpOf = (t = '') => (t.match(/🪽\s*OTP\s*:?\s*(\d{4,8})/i) || t.match(/(?:OTP|Code|كود)\s*:?\s*(\d{4,8})/i) || [])[1] || null

function stopMonitor(jid) {
  const mon = S.monitors.get(jid)
  if (!mon) return
  try { if (S.client) S.client.removeEventHandler(mon.onMsg, mon.ev) } catch (e) { }
  clearTimeout(mon.timer)
  S.monitors.delete(jid)
}

function startMonitor(jid, conn, number, afterId) {
  stopMonitor(jid)
  if (!S.client) return
  const { NewMessage } = loadLib()
  const ev = new NewMessage({})
  const onMsg = async (event) => {
    try {
      const msg = event.message
      if (!msg || msg.out || (afterId && msg.id <= afterId)) return
      const sender = await msg.getSender().catch(() => null)
      if (!sender || !sender.username || sender.username.toLowerCase() !== BOT_USER.toLowerCase()) return
      const code = otpOf(msg.message)
      if (!code) return

      const caption = box(L('كــود التحقــق وصــل', '🪽'), KV('ᥒᥙmᑲᥱꭇ', number), KV('ᥴ᥆ժᥱ', code, '🪽'))
      const interactive = {
        body: { text: caption },
        footer: { text: 'TempNumber' },
        nativeFlowMessage: {
          buttons: [
            { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: 'انســخ الكــود', copy_code: code }) }
          ]
        }
      }

      await relay(conn, msg, interactive)
      stopMonitor(jid)
    } catch (e) { console.error('[tg-otp]', e) }
  }
  S.client.addEventHandler(onMsg, ev)
  const timer = setTimeout(() => {
    stopMonitor(jid)
    conn.sendMessage(jid, { text: box(L('وقــت انتظــار الكــود خلــص (10 دقايــق', '⏳')) }).catch(() => { })
  }, OTP_WAIT)
  S.monitors.set(jid, { onMsg, ev, timer })
}

const getFlow = (jid) => { const f = S.flows.get(jid); if (!f || Date.now() - f.ts > STATE_TTL) { S.flows.delete(jid); return null } return f }
const setFlow = (jid, f) => S.flows.set(jid, Object.assign({}, f, { ts: Date.now() }))

async function relay(conn, m, interactive) {
  const msg = generateWAMessageFromContent(m.chat, { viewOnceMessage: { message: { interactiveMessage: interactive } } }, { userJid: conn.user.jid, quoted: m })
  return conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
}

const sendPlatforms = (conn, m, platforms, prefix) => relay(conn, m, {
  header: { title: 'اختــار التطبيــق', hasMediaAttachment: false },
  body: { text: box(L('اختــار المنصــة', '🪽'), KV('ᥴ᥆ᥙᥒ𝗍', platforms.length, '🪽')) },
  footer: { text: 'TempNumber' },
  nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'اعــرض المنصــات', sections: [{ title: 'المنصــات المتاحــة', rows: platforms.map((c, i) => ({ id: `${prefix}رقم-مؤقت-منصة ${i}`, title: rowTitle(c.text), description: c.text.slice(0, 60) })) }] }) }] },
})

const sendCountries = (conn, m, countries, prefix) => relay(conn, m, {
  header: { title: 'اختار البلد', hasMediaAttachment: false },
  body: { text: box(L('اختار البلد', '🪽'), KV('ᥴ᥆ᥙᥒ𝗍', countries.length, '🪽')) },
  footer: { text: 'TempNumber' },
  nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'اعــرض البلــد', sections: [{ title: 'البلاد المتاحة', rows: countries.map((c, i) => ({ id: `${prefix}رقم-مؤقت-دولة ${i}`, title: rowTitle(c.text), description: c.text.slice(0, 60) })) }] }) }] },
})

const sendNumbers = (conn, m, numbers, prefix) => relay(conn, m, {
  header: { title: 'اختار الرقم', hasMediaAttachment: false },
  body: { text: box(L('اختار الرقم', '🪽'), KV('ᥴ᥆ᥙᥒ𝗍', numbers.length, '🪽')) },
  footer: { text: 'TempNumber' },
  nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'اعــرض الأرقــام', sections: [{ title: 'الأرقــام المتاحــة', rows: numbers.map((c, i) => ({ id: `${prefix}رقم-مؤقت-اختيار ${i}`, title: rowTitle(c.text), description: c.text.slice(0, 60) })) }] }) }] },
})

const sendNumberCard = (conn, m, lines, prefix) => relay(conn, m, {
  body: { text: box(...lines) },
  footer: { text: 'TempNumber' },
  nativeFlowMessage: { buttons: [
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'رقــم جديــد', id: `${prefix}رقم-مؤقت-جديد` }) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'بلــد تانــي', id: `${prefix}رقم-مؤقت` }) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'هات الكــود', id: `${prefix}رقم-مؤقت-كود` }) },
  ] },
})

const fail = (m, title, detail) => m.reply(box(L(title, '🪽'), ...(detail ? [Q(String(detail).slice(0, 300))] : [])))
const needLink = (m, prefix) => m.reply(box(L('تلجرام مش متوصّــل', '🪽'), KV('وصّــل الأول', `${prefix}تلجرام ربــط`)))

async function lastSMS(m, { conn, usedPrefix }) {
  if (!(await initClient())) return needLink(m, usedPrefix)
  try { await m.react('⏳') } catch (e) { }

  try {
    const peer = await botPeer()
    await S.client.sendMessage(peer, { message: '/start' })
    await sleep(1500)

    let msgs = await S.client.getMessages(BOT_USER, { limit: 1 })
    if (!msgs || !msgs[0]) return fail(m, 'البوت مردش')

    let currentMsg = msgs[0]
    let btns = buttonsOf(currentMsg)
    const lastSmsBtn = btns.find(b => /Last SMS|آخر رسالة/i.test(b.text))

    if (!lastSmsBtn) return fail(m, 'زر آخــر SMS مش موجــود')

    const changed = waitChange(currentMsg.id, currentMsg.message || '', 10000)
    await click(currentMsg.id, lastSmsBtn.data64)
    const smsMsg = await changed

    if (!smsMsg) return fail(m, 'إحصائيــات الـ SMS موصلتش')

    const smsText = box(L('إحصائيــات آخــر رســالة', '🪽'), Q(smsMsg.message || 'مفيش نص'))

    await conn.sendMessage(m.chat, { text: smsText }, { quoted: m })
    await m.react('🪽')
  } catch (e) {
    await m.react('🪽')
    fail(m, 'حصل خطأ', e.message)
  }
}

async function pickPlatform(m, { conn, usedPrefix }, idx) {
  const st = getFlow(m.chat)
  if (!st || st.step !== 'platform') return fail(m, 'ابدا الأول', `${usedPrefix}رقــم-مؤقـــت`)
  const pick = st.platforms[idx]
  if (!pick) return fail(m, 'المنصــة مش موجودة')

  try { await m.react('⏳') } catch (e) { }

  const latest = await getLatestBotMsg()
  if (!latest) return fail(m, 'الرسالة مش موجودة')

  const changed = waitChange(latest.id, latest.message || '', 10000)
  await click(latest.id, pick.data64)
  const countryMsg = await changed
  if (!countryMsg) return fail(m, 'البلــد موصلتش')

  const countries = buttonsOf(countryMsg)
  if (!countries.length) return fail(m, 'قايمــة البلــد موصلتش')

  setFlow(m.chat, { step: 'country', msgId: countryMsg.id, msgText: countryMsg.message || '', countries, platform: pick.text })
  try { await m.react('🪽') } catch (e) { }
  return sendCountries(conn, m, countries, usedPrefix)
}

async function pickCountry(m, { conn, usedPrefix }, idx) {
  const st = getFlow(m.chat)
  if (!st || st.step !== 'country') return fail(m, 'ابدا الأول', `${usedPrefix}رقــم-مؤقـــت`)
  const pick = st.countries[idx]
  if (!pick) return fail(m, 'البلــد مش موجــود')

  try { await m.react('⏳') } catch (e) { }

  const latest = await getLatestBotMsg()
  if (!latest) return fail(m, 'الرسالة مش موجودة')

  const changed = waitChange(latest.id, latest.message || '', 10000)
  await click(latest.id, pick.data64)
  const numMsg = await changed
  if (!numMsg) return fail(m, 'الأرقــام موصلتش')

  const buttons = buttonsOf(numMsg)
  let numbers = buttons.filter(b => /\+\d{7,15}/.test(b.text))

  if (!numbers.length) {
    const textNumbers = phoneOf(numMsg.message || '')
    if (textNumbers) numbers = [{ text: textNumbers, data64: '' }]
  }

  if (!numbers.length) return fail(m, 'مفيــش أرقــام وصلت')

  if (numbers.length === 1) {
    const number = phoneOf(numbers[0].text) || numbers[0].text
    setFlow(m.chat, { step: 'number', msgId: numMsg.id, msgText: numMsg.message || '', number, platform: st.platform, country: pick.text, numBtns: buttonsOf(numMsg) })
    startMonitor(m.chat, conn, number, numMsg.id)
    try { await m.react('🪽') } catch (e) { }
    return sendNumberCard(conn, m, [L('الرقم وصل', '🪽'), KV('᥉ᥱꭇ᥎𝗂ᥴᥱ', st.platform), KV('ᥴ᥆ᥙᥒ𝗍ꭇᥡ', pick.text, '🪽'), KV('ᥒᥙmᑲᥱꭇ', number, '🪽'), Q('هبعتلك الكود لوحده أول ما يوصل')], usedPrefix)
  }

  setFlow(m.chat, { step: 'choose_num', msgId: numMsg.id, msgText: numMsg.message || '', numbers, platform: st.platform, country: pick.text })
  try { await m.react('🪽') } catch (e) { }
  return sendNumbers(conn, m, numbers, usedPrefix)
}

async function pickNumber(m, { conn, usedPrefix }, idx) {
  const st = getFlow(m.chat)
  if (!st || st.step !== 'choose_num') return fail(m, 'ابدا الأول', `${usedPrefix}رقــم-مؤقـــت`)
  const pick = st.numbers[idx]
  if (!pick) return fail(m, 'الرقــم مش موجــود')

  try { await m.react('⏳') } catch (e) { }

  const latest = await getLatestBotMsg()
  if (!latest) return fail(m, 'الرسالة مش موجودة')

  const changed = waitChange(latest.id, latest.message || '', 10000)
  await click(latest.id, pick.data64)
  const numMsg = await changed
  if (!numMsg) return fail(m, 'تأكيــد الرقــم موصــلش')

  const number = phoneOf(pick.text) || pick.text
  setFlow(m.chat, { step: 'number', msgId: numMsg.id, msgText: numMsg.message || '', number, platform: st.platform, country: st.country, numBtns: buttonsOf(numMsg) })
  startMonitor(m.chat, conn, number, numMsg.id)
  try { await m.react('🪽') } catch (e) { }
  return sendNumberCard(conn, m, [L('الرقم وصل', '🪽'), KV('᥉ᥱꭇ᥎𝗂ᥴᥱ', st.platform), KV('ᥴ᥆ᥙᥒ𝗍ꭇᥡ', st.country, '🪽'), KV('ᥒᥙmᑲᥱꭇ', number, '🪽'), Q('هبعتلك الكود لوحده أول ما يوصل')], usedPrefix)
}

async function numberCommands(m, ctx) {
  const { conn, text = '', usedPrefix, command } = ctx
  if (!(await initClient())) return needLink(m, usedPrefix)

  if (command === 'اخر_رسالة' || command === 'last_sms') {
    return lastSMS(m, { conn, usedPrefix })
  }

  if (command === 'رقم-مؤقت-منصة' && /^[\d٠-٩۰-۹]+$/.test(text.trim())) {
    return pickPlatform(m, ctx, parseInt(latin(text)))
  }

  if (command === 'رقم-مؤقت-دولة' && /^[\d٠-٩۰-۹]+$/.test(text.trim())) {
    return pickCountry(m, ctx, parseInt(latin(text)))
  }

  if (command === 'رقم-مؤقت-اختيار' && /^[\d٠-٩۰-۹]+$/.test(text.trim())) {
    return pickNumber(m, ctx, parseInt(latin(text)))
  }

  if (command === 'رقم-مؤقت-كود') {
    try {
      for (const msg of await S.client.getMessages(BOT_USER, { limit: 15 })) {
        if (msg.out) continue
        const code = otpOf(msg.message)
        if (code) return m.reply(box(L('كــود التحقــق', '🪽'), KV('ᥴ᥆ժᥱ', code, '🪽')))
      }
      return m.reply(box(L('الكــود لســه موصــلش', '⏳'), Q('هيوصلك تلقائيــًا أول مــا يوصــل')))
    } catch (e) { return fail(m, 'معرفنــاش نجيــب الكــود', e.message) }
  }

  if (command === 'رقم-مؤقت-جديد') {
    const st = getFlow(m.chat)
    if (!st || !st.numBtns) return fail(m, 'هات رقــم الأول', `${usedPrefix}رقــم-مؤقـــت`)
    const btn = st.numBtns.find(b => /جديد|new|change|تغيير|آخر/i.test(b.text)) || st.numBtns[0]
    if (!btn) return fail(m, 'مفيــش زر رقــم جديــد')
    try { await m.react('⏳') } catch (e) { }

    const latest = await getLatestBotMsg()
    if (!latest) return fail(m, 'الرسالة مش موجودة')

    const changed = waitChange(latest.id, latest.message || '', 10000)
    await click(latest.id, btn.data64)
    const fresh = await changed
    if (!fresh) return fail(m, 'الرقــم موصــلش')
    const number = phoneOf(fresh.message || '') || '—'
    setFlow(m.chat, Object.assign({}, st, { msgId: fresh.id, msgText: fresh.message || '', number, numBtns: buttonsOf(fresh) }))
    startMonitor(m.chat, conn, number, fresh.id)
    return sendNumberCard(conn, m, [L('رقــم جديــد وصــل', '🪽'), KV('ᥴ᥆ᥙᥒ𝗍ꭇᥡ', st.country, '🪽'), KV('ᥒᥙmᑲᥱꭇ', number, '🪽'), Q('هبعــت الكــود تلقائيــًا')], usedPrefix)
  }

  try { await m.react('⏳') } catch (e) { }
  S.flows.delete(m.chat)
  const msgs = await S.client.getMessages(BOT_USER, { limit: 1 })
  const prev = (msgs && msgs[0] && msgs[0].id) || 0

  const first = waitBotMsg(prev, 8000)
  await S.client.sendMessage(BOT_USER, { message: '/start' })
  let startMsg = await first
  if (!startMsg) return fail(m, 'البوت مردش')
  if (!buttonsOf(startMsg).length) startMsg = await waitBotMsg(startMsg.id, 5000)
  if (!startMsg) return fail(m, 'القايمــة موصلتش')

  let services = buttonsOf(startMsg)
  let langBtn = services.find(b => /عربي|العربية|arabic/i.test(b.text))

  if (langBtn) {
    const langChange = waitChange(startMsg.id, startMsg.message || '', 10000)
    await click(startMsg.id, langBtn.data64)
    const langMsg = await langChange
    if (langMsg) startMsg = langMsg
    await sleep(2000)
  }

  let platformMsg = startMsg
  let platformBtns = buttonsOf(platformMsg)

  const startWait = Date.now()
  while (Date.now() - startWait < 10000) {
    platformBtns = buttonsOf(platformMsg)
    const isPlatforms = platformBtns.some(b => /whats|facebook|instagram|tiktok|imo/i.test(b.text))
    if (isPlatforms) break

    await sleep(1000)
    const latest = await S.client.getMessages(BOT_USER, { limit: 1 })
    if (latest && latest[0] && latest[0].id > platformMsg.id) {
      platformMsg = latest[0]
    }
  }

  platformBtns = buttonsOf(platformMsg)
  if (!platformBtns.length) return fail(m, 'قايمــة المنصــات موصلتش')

  setFlow(m.chat, { step: 'platform', msgId: platformMsg.id, msgText: platformMsg.message || '', platforms: platformBtns })
  try { await m.react('🪽') } catch (e) { }
  return sendPlatforms(conn, m, platformBtns, usedPrefix)
}

let handler = async (m, ctx) => {
  try {
    if (ctx.command === 'تلجرام') return await linkCommands(m, ctx)
    return await numberCommands(m, ctx)
  } catch (e) {
    console.error('[tg]', e)
    try { await m.react('🪽') } catch (e2) { }
    return fail(m, 'حصل خطأ', (e && e.message) || e)
  }
}

handler.help = ['تلجرام', 'رقم-مؤقت', 'اخر_رسالة']
handler.tags = ['owner','section10']
handler.command = /^(تلجرام|رقم-مؤقت|رقم-مؤقت-منصة|رقم-مؤقت-دولة|رقم-مؤقت-اختيار|رقم-مؤقت-جديد|رقم-مؤقت-كود|اخر_رسالة|last_sms)$/i
handler.rowner = true

handler.execOwner = true
export default handler