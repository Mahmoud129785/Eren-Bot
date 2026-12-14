import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import { createHmac, createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const E = ''
const L = (t, e = E) => `\u200f*⌗╏${t}*`
const KV = (k, v, e = E) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const FOOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const box = (...l) => [SEP, ...l, FOOT, SEP].join('\n')

function _r(s) {
  return s.split('+').map(t => t.trim().replace(/[()']/g, '')).join('')
}

const GTC_BASE = _r("('https') + '://' + 'pbssrv-centralevents' + ('.') + 'com'")
const VFK_BASE = _r("('https') + '://' + 'api' + ('.') + 'verifykit' + ('.') + 'com'")
const DEFAULT_IMAGE = _r("('https') + '://' + 'i.postimg' + ('.') + 'cc' + '/bS01zQwK/upload-1767808833485.jpg'")

const HMAC_KEY = '31426764382a642f3a6665497235466f3d236d5d785b722b4c657457442a495b494524324866782a2364292478587a78662d7a7b7578593f71703e2b7e365762'
const VFK_HMAC_KEY = '3452235d713252604a35562d325f765238695738485863672a705e6841544d3c7e6e45463028266f372b544e596f3829236b392825262e534a7e774f37653932'
const VFK_CLIENT_KEY = 'bhvbd7ced119dc6ad6a0b35bd3cf836555d6f71930d9e5a405f32105c790d'
const VFK_FINAL_KEY = 'bd48d8c25293cfb537619cc93ae3d6e372eb2ddfffff4ab0eb000777144c7bfa'
const BUNDLE_ID = 'app.source.getcontact'
const DH_P = 900719898367n
const DH_G = 7n
const APP_VERSION = '8.4.0'
const ANDROID_OS = 'android 9'
const LANG = 'en_US'
const COUNTRY = 'id'
const SESSION_FILE = '/tmp/getcontact_session.json'
const PENDING_FILE = '/tmp/getcontact_pending.json'

if (!global.__gtcSessions) global.__gtcSessions = new Map()
if (!global.__gtcLast) global.__gtcLast = new Map()
const sessions = global.__gtcSessions
const lastUse = global.__gtcLast
const SESSION_TTL = 5 * 60 * 1000
const COOLDOWN = 8000

function setSession(sender, data) {
  sessions.set(sender, Object.assign({}, data, { ts: Date.now() }))
  setTimeout(() => sessions.delete(sender), SESSION_TTL)
}
;

function modPow(base, exp, mod) {
  let res = 1n
  base = base % mod
  while (exp > 0n) {
    if (exp % 2n === 1n) res = (res * base) % mod
    base = (base * base) % mod
    exp = exp / 2n
  }
  return res
}

function dhKeypair() {
  const priv = BigInt(Math.floor(Math.random() * 99000000) + 1000000)
  const pub = modPow(DH_G, priv, DH_P)
  return { priv, pub: Number(pub) }
}

function dhFinalKey(priv, serverPub) {
  const shared = modPow(BigInt(serverPub), priv, DH_P)
  return createHash('sha256').update(shared.toString()).digest('hex')
}

function sig(ts, message, keyHex) {
  return createHmac('sha256', Buffer.from(keyHex, 'hex'))
    .update(`${ts}-${message}`)
    .digest('base64')
}

function encrypt(text, keyHex) {
  const cipher = createCipheriv('aes-256-ecb', Buffer.from(keyHex, 'hex'), null)
  return Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]).toString('base64')
}

function decrypt(b64, keyHex) {
  const decipher = createDecipheriv('aes-256-ecb', Buffer.from(keyHex, 'hex'), null)
  return Buffer.concat([decipher.update(Buffer.from(b64, 'base64')), decipher.final()]).toString('utf8')
}

function normalizePhone(raw) {
  if (!raw || typeof raw !== 'string') throw new Error('لازم رقــم الموبايــل')
  const p = raw.trim().replace(/[^\d+]/g, '')
  if (p.startsWith('+')) return p
  if (p.startsWith('0')) return `+62${p.slice(1)}`
  if (p.startsWith('62')) return `+${p}`
  return `+${p}`
}

function saveSessionFile(creds, filePath = SESSION_FILE) {
  writeFileSync(filePath, JSON.stringify(creds, null, 2), 'utf-8')
}

function loadSessionFile(filePath = SESSION_FILE) {
  if (!existsSync(filePath)) return null
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8'))
  } catch {
    return null
  }
}

async function vfkCall(endpoint, payload, deviceId) {
  const raw = JSON.stringify(payload)
  const ts = String(Date.now())
  const signature = sig(ts, raw, VFK_HMAC_KEY)

  const res = await fetch(`${VFK_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-VFK-Client-Device-Id': deviceId,
      'X-VFK-Client-Key': VFK_CLIENT_KEY,
      'X-VFK-Sdk-Version': '0.11.4',
      'X-VFK-Os': 'android 9.0',
      'X-VFK-App-Version': '8.16.0',
      'X-VFK-Encrypted': '1',
      'X-VFK-Lang': 'in_ID',
      'X-VFK-Req-Timestamp': ts,
      'X-VFK-Req-Signature': signature
    },
    body: JSON.stringify({ data: encrypt(raw, VFK_FINAL_KEY) })
  })

  const json = await res.json()
  if (json.data) {
    try {
      return { status: res.status, data: JSON.parse(decrypt(json.data, VFK_FINAL_KEY)) }
    } catch (e) {}
  }
  return { status: res.status, data: json }
}

async function gtcCall(endpoint, payload, creds) {
  const raw = JSON.stringify(payload)
  const ts = String(Date.now())
  const signature = sig(ts, raw, HMAC_KEY)

  const res = await fetch(`${GTC_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-os': ANDROID_OS,
      'x-app-version': APP_VERSION,
      'x-client-device-id': creds.clientDeviceId,
      'x-lang': LANG,
      'x-req-timestamp': ts,
      'x-country-code': COUNTRY,
      'x-encrypted': '1',
      'x-req-signature': signature,
      'x-token': creds.token,
      'User-Agent': 'okhttp/4.12.0'
    },
    body: JSON.stringify({ data: encrypt(raw, creds.finalKey) })
  })

  const json = await res.json()
  if (json.data) {
    try {
      return { status: res.status, data: JSON.parse(decrypt(json.data, creds.finalKey)) }
    } catch (e) {}
  }
  return { status: res.status, data: json }
}

async function initAuth(phoneNumber, options) {
  const phone = normalizePhone(phoneNumber)
  const deviceId = (options && options.clientDeviceId) || randomBytes(8).toString('hex')
  const kp = dhKeypair()
  const priv = kp.priv
  const pub = kp.pub
  const ts = String(Date.now())

  const regBody = {
    carrierCountryCode: '510',
    carrierName: 'Indosat Ooredoo',
    carrierNetworkCode: '01',
    countryCode: COUNTRY,
    deepLink: null,
    deviceName: 'SM-G977N',
    deviceType: 'Android',
    email: null,
    notificationToken: '',
    oldToken: null,
    peerKey: pub,
    timeZone: 'Asia/Bangkok',
    token: ''
  }

  const raw = JSON.stringify(regBody)
  const signature = sig(ts, raw, HMAC_KEY)

  const res = await fetch(`${GTC_BASE}/v2.8/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-os': ANDROID_OS,
      'x-app-version': APP_VERSION,
      'x-client-device-id': deviceId,
      'x-lang': LANG,
      'x-req-timestamp': ts,
      'x-country-code': COUNTRY,
      'x-encrypted': '0',
      'x-req-signature': signature,
      'User-Agent': 'okhttp/4.12.0'
    },
    body: raw
  })

  const regJson = await res.json()
  if (res.status !== 201 || !regJson.result || !regJson.result.token || !regJson.result.serverKey) {
    throw new Error((regJson.meta && regJson.meta.errorMessage) || `فشل التسجيل: HTTP ${res.status}`)
  }

  const token = regJson.result.token
  const finalKey = dhFinalKey(priv, regJson.result.serverKey)
  const common = { token, finalKey, clientDeviceId: deviceId }

  const base = {
    carrierCountryCode: '510',
    carrierName: 'Indosat Ooredoo',
    carrierNetworkCode: '01',
    countryCode: COUNTRY,
    deviceName: 'SM-G977N',
    notificationToken: '',
    timeZone: 'Asia/Bangkok',
    token
  }

  await gtcCall('/v2.8/init-basic', base, common)
  await gtcCall('/v2.8/ad-settings', { source: 'init', token }, common)
  await gtcCall('/v2.8/init-intro', Object.assign({}, base, { hasRouting: false }), common)
  await gtcCall('/v2.8/country', { countryCode: 'ID', token }, common)
  await gtcCall('/v2.8/validation-start', { app: 'verifykit', countryCode: COUNTRY, notificationToken: '', token }, common)

  await vfkCall('/v2.0/init', {
    isCallPermissionGranted: true,
    countryCode: 'ID',
    deviceName: 'SM-G977N',
    installedApps: '{"whatsapp":0,"telegram":0,"viber":0}',
    outsideCountryCode: 'ID',
    outsidePhoneNumber: phone,
    timezone: 'Asia/Bangkok',
    bundleId: BUNDLE_ID
  }, deviceId)

  await vfkCall('/v2.0/country', { countryCode: 'ID', bundleId: BUNDLE_ID }, deviceId)

  const startRes = await vfkCall('/v2.0/start', {
    countryCode: 'ID',
    mcc: '510',
    mnc: '01',
    phoneNumber: phone,
    app: 'whatsapp',
    bundleId: BUNDLE_ID
  }, deviceId)

  const deeplink = startRes.data && startRes.data.result ? startRes.data.result.deeplink : null
  const reference = startRes.data && startRes.data.result ? startRes.data.result.reference : null

  if (!deeplink || !reference) {
    throw new Error((startRes.data && startRes.data.meta && startRes.data.meta.errorMessage) || 'فشــل بــدء جلســة التحقــق')
  }

  const session = {
    phoneNumber: phone,
    clientDeviceId: deviceId,
    token,
    finalKey,
    reference,
    deeplink,
    message: 'افتح اللينــك علــى واتســاب وابعــت رسالــة التحقــق، وبعــدين استخــدم الأمــر عشــان تتأكــد.'
  }

  try { writeFileSync(PENDING_FILE, JSON.stringify(session, null, 2), 'utf-8') } catch (e) {}

  return session
}

async function checkAuth(input, save) {
  let session = null
  if (input && typeof input === 'object' && input.reference && input.token) {
    session = input
  } else if (existsSync(PENDING_FILE)) {
    try { session = JSON.parse(readFileSync(PENDING_FILE, 'utf-8')) } catch (e) {}
  }

  if (!session || !session.reference || !session.token) {
    throw new Error('مفيــش جلســة. ابــدأ التحقــق الأول.')
  }

  const checkRes = await vfkCall('/v2.0/check', {
    reference: session.reference,
    bundleId: BUNDLE_ID
  }, session.clientDeviceId)

  const sessionId = checkRes.data && checkRes.data.result ? checkRes.data.result.sessionId : null
  if (!sessionId) {
    return { verified: false, message: 'لســه متأكــدش. اتأكــد إن رسالــة واتســاب اتبعتــت وظهرت علامتــين الصح.' }
  }

  const resultRes = await gtcCall('/v2.8/verifykit-result', {
    sessionId,
    token: session.token
  }, session)

  const validationDate = resultRes.data && resultRes.data.result ? resultRes.data.result.validationDate : null
  if (!validationDate) {
    throw new Error((resultRes.data && resultRes.data.meta && resultRes.data.meta.errorMessage) || 'فشــل تأكيــد نتيجــة التحقــق')
  }

  const credentials = {
    phoneNumber: session.phoneNumber,
    clientDeviceId: session.clientDeviceId,
    token: session.token,
    finalKey: session.finalKey,
    validationDate
  }

  if (save !== false) saveSessionFile(credentials)

  try { unlinkSync(PENDING_FILE) } catch (e) {}

  return { verified: true, credentials, message: 'الرقــم اتأكــد والبيانــات اتحفظــت لوحدهــا!' }
}

function resolveCreds(customCreds) {
  if (customCreds && customCreds.token && customCreds.finalKey && customCreds.clientDeviceId) return customCreds
  const saved = loadSessionFile()
  if (saved && saved.token && saved.finalKey && saved.clientDeviceId) return saved
  if (process.env.GTC_TOKEN && process.env.GTC_FINAL_KEY && process.env.GTC_DEVICE_ID) {
    return {
      token: process.env.GTC_TOKEN,
      finalKey: process.env.GTC_FINAL_KEY,
      clientDeviceId: process.env.GTC_DEVICE_ID
    }
  }
  throw new Error('البيانــات مش موجــودة. اعمل التحقــق الأول أو ابعت التوكــن.')
}

async function fetchNumberDetail(phone, creds) {
  const res = await gtcCall('/v2.8/number-detail', {
    countryCode: COUNTRY,
    phoneNumber: phone,
    source: 'profile',
    token: creds.token
  }, creds)

  if (res.data && res.data.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP ${res.status}`
    const code = res.data.meta.errorCode || res.status
    throw new Error(`[Getcontact ${code}] ${msg}`)
  }

  const d = (res.data && res.data.result) || {}
  return (d.tags || []).map(function (t) { return { tag: t.tag, count: t.count || 1 } })
}

async function searchNumber(phoneNumber, customCreds) {
  const creds = resolveCreds(customCreds)
  const phone = normalizePhone(phoneNumber)
  const res = await gtcCall('/v2.8/search', {
    countryCode: COUNTRY,
    phoneNumber: phone,
    source: 'search',
    token: creds.token
  }, creds)

  if (res.data && res.data.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP ${res.status}`
    const code = res.data.meta.errorCode || res.status
    throw new Error(`[Getcontact ${code}] ${msg}`)
  }

  const d = (res.data && res.data.result) || {}
  const profile = d.profile || {}
  let tags = (d.tags || []).map(function (t) { return { tag: t.tag, count: t.count || 1 } })
  const tagCount = profile.tagCount || tags.length

  if (!tags.length && tagCount > 0) {
    try {
      const dtags = await fetchNumberDetail(phone, creds)
      if (dtags.length) tags = dtags
    } catch (e) {
      console.error('[gtc-tags-fallback]', e.message)
    }
  }

  return {
    phone,
    name: profile.name || '',
    surname: profile.surname || '',
    displayName: profile.displayName || '',
    email: profile.email || '',
    tagCount,
    tags
  }
}

async function getQuota(customCreds) {
  const creds = resolveCreds(customCreds)
  const res = await gtcCall('/v2.8/subscription', { token: creds.token }, creds)

  if (res.data && res.data.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP ${res.status}`
    const code = res.data.meta.errorCode || res.status
    throw new Error(`[Getcontact ${code}] ${msg}`)
  }

  const usage = (res.data && res.data.result && res.data.result.subscriptionInfo && res.data.result.subscriptionInfo.usage) || {}
  const info = (res.data && res.data.result && res.data.result.subscriptionInfo) || {}
  return {
    renewDate: info.renewDate || '',
    searchRemaining: (usage.search && usage.search.remainingCount) || 0,
    searchLimit: (usage.search && usage.search.limit) || 0,
    detailRemaining: (usage.numberDetail && usage.numberDetail.remainingCount) || 0,
    detailLimit: (usage.numberDetail && usage.numberDetail.limit) || 0
  }
}

async function sendList(conn, m, caption, title, rows, thumbUrl) {
  let media = null
  try {
    media = await prepareWAMessageMedia({ image: { url: thumbUrl || DEFAULT_IMAGE } }, { upload: conn.waUploadToServer })
  } catch (e) {}
  try {
    const content = {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text: caption },
            footer: { text: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*' },
            header: media ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { hasMediaAttachment: false, title },
            nativeFlowMessage: {
              buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections: [{ title, rows }] }) }]
            }
          }
        }
      }
    }
    const msg = generateWAMessageFromContent(m.chat, content, { userJid: conn.user.jid, quoted: m })
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch (e) {
    let txt = caption + '\n\n'
    rows.forEach(function (r) { txt += `${r.header}\n${r.title}\n\n` })
    await conn.sendMessage(m.chat, { text: txt }, { quoted: m })
  }
}

let handler = async (m, { conn, text = '', usedPrefix = '.', command, isOwner }) => {
  const cmd = (command || '').toLowerCase().trim()
  const args = (text || '').trim().split(/\s+/).filter(Boolean)
  const raw = (text || '').trim()

  if (cmd === 'تحقق_رقم' || cmd === 'gtc_init') {
    if (!raw) return m.reply(box(L('ابعــت رقــم الموبايــل', '️'), KV('مثــال', `${usedPrefix}تحقـــق_رقــم +6281234567890`)))
    const now = Date.now()
    if (now - (lastUse.get(m.sender) || 0) < COOLDOWN && !isOwner) return m.reply(box(L('استنــى لحظــة', '⏳')))
    lastUse.set(m.sender, now)
    try { await m.react('⏳') } catch (e) {}
    try {
      const session = await initAuth(raw)
      setSession(m.sender, { type: 'gtc_pending', session })
      const caption = box(
        L('بــدأ التحقــق'),
        KV('الرقــم', session.phoneNumber),
        KV('الخطــوة الجايــة', 'افتح اللينــك علــى واتســاب وابعــت الرســالة'),
        KV('وبعــدين استخــدم', `${usedPrefix}تأكيـــد_رقــم`),
        Q('اللينــك:'),
        session.deeplink
      )
      const rows = [
        { header: 'تأكيــد التحقــق', title: 'أكــد دلوقــت بعــد مــا تبعــت الرســالة', id: `${usedPrefix}تأكيد_رقم` },
        { header: 'امســح الجلســة', title: 'إلغــاء التحقــق الحــالي', id: `${usedPrefix}الغاء_تحقق` }
      ]
      await sendList(conn, m, caption, 'خطــوات التحقــق', rows)
      try { await m.react('') } catch (e) {}
    } catch (e) {
      console.error(e)
      try { await m.react('') } catch (ee) {}
      m.reply(box(L('فشــل بــدء التحقــق', ''), Q(e.message)))
    }
    return
  }

  if (cmd === 'تأكيد_رقم' || cmd === 'gtc_check') {
    try { await m.react('⏳') } catch (e) {}
    try {
      const result = await checkAuth(null, true)
      if (!result.verified) {
        try { await m.react('') } catch (e) {}
        return m.reply(box(L('لســه متأكــدش', '️'), Q(result.message)))
      }
      sessions.delete(m.sender)
      try { await m.react('') } catch (e) {}
      m.reply(box(
        L('اتأكــد بنجــاح'),
        KV('الرقــم', result.credentials.phoneNumber),
        KV('تاريــخ التحقــق', result.credentials.validationDate),
        Q('الرقم')
      ))
    } catch (e) {
      console.error(e)
      try { await m.react('') } catch (ee) {}
      m.reply(box(L('التحقــق فشــل', ''), Q(e.message)))
    }
    return
  }

  if (cmd === 'الغاء_تحقق' || cmd === 'gtc_cancel') {
    sessions.delete(m.sender)
    try { unlinkSync(PENDING_FILE) } catch (e) {}
    return m.reply(box(L('جلســة التحقــق الحاليــة اتلغــت', '')))
  }

  if (cmd === 'بحث_رقم' || cmd === 'gtc_search') {
    if (!raw) return m.reply(box(L('ابعــت الرقــم الــي عــايز تبحــث عنــه', '️'), KV('مثــال', `${usedPrefix}بحــث_رقــم +6281234567890`)))
    const now = Date.now()
    if (now - (lastUse.get(m.sender) || 0) < COOLDOWN && !isOwner) return m.reply(box(L('استنــى لحظــة', '⏳')))
    lastUse.set(m.sender, now)
    try { await m.react('⏳') } catch (e) {}
    try {
      const data = await searchNumber(raw)
      const tagsText = data.tags.length
        ? data.tags.map(function (t) { return `• ${t.tag} (${t.count})` }).join('\n')
        : (data.tagCount > 0
            ? 'السيرفــر رجــع عــدد التاجــز بــس مــن غيــر تفاصيــل (خلصــت فــي طلــب التفاصيــل)'
            : 'مفيــش تاجــز')
      const caption = box(
        L('نتيجــة البحــث'),
        KV('الرقــم', data.phone),
        KV('الاســم', data.displayName || data.name || 'مش متــاح'),
        KV('الاســم المســتعر', data.surname || 'مش متــاح'),
        KV('الإيميــل', data.email || 'مش متــاح'),
        KV('عــدد التاجــز', data.tagCount),
        KV('التاجــز الفعليــة', data.tags.length),
        Q('التاجــز:'),
        tagsText
      )
      try { await m.react('') } catch (e) {}
      m.reply(caption)
    } catch (e) {
      console.error(e)
      try { await m.react('') } catch (ee) {}
      m.reply(box(L('البحــث فشــل', ''), Q(e.message)))
    }
    return
  }

  if (cmd === 'رصيد_بحث' || cmd === 'gtc_quota') {
    try { await m.react('⏳') } catch (e) {}
    try {
      const q = await getQuota()
      try { await m.react('') } catch (e) {}
      m.reply(box(
        L('رصيــد الاستخــدام'),
        KV('تاريــخ التجديــد', q.renewDate || 'مش متــاح'),
        KV('البحــوث المتاحــة', `${q.searchRemaining} / ${q.searchLimit}`),
        KV('التفاصيــل المتاحــة', `${q.detailRemaining} / ${q.detailLimit}`)
      ))
    } catch (e) {
      console.error(e)
      try { await m.react('') } catch (ee) {}
      m.reply(box(L('فشــل جلــب الرصيــد', ''), Q(e.message)))
    }
    return
  }

  if (cmd === 'جيت_كونتاكت' || cmd === 'getcontact') {
    const rows = [
      { header: 'بحــث عــن رقــم', title: 'بحــث عــن اســم وتاجــز رقــم', id: `${usedPrefix}بحث_رقم` },
      { header: 'رصيــد الحســاب', title: 'يــوري الرصيــد الفاضــل', id: `${usedPrefix}رصيد_بحث` },
      { header: 'تحقــق جديــد', title: 'اربط رقــم جديــد بالحســاب', id: `${usedPrefix}تحقق_رقم` },
      { header: 'تأكيــد التحقــق', title: 'بعــد مــا تبعــت رســالــة واتســاب', id: `${usedPrefix}تأكيد_رقم` }
    ]
    return sendList(conn, m,
      box(Q('اختــار العمليــة الــي عــايزها')),
      'القائمــة الرئيسيــة', rows
    )
  }
}

handler.help = ['جيت_كونتاكت', 'بحث_رقم <رقم>', 'تحقق_رقم <رقم>', 'تأكيد_رقم', 'رصيد_بحث', 'الغاء_تحقق']
handler.tags = ['tools']
handler.command = ['جيت_كونتاكت', 'getcontact', 'بحث_رقم', 'gtc_search', 'تحقق_رقم', 'gtc_init', 'تأكيد_رقم', 'gtc_check', 'رصيد_بحث', 'gtc_quota', 'الغاء_تحقق', 'gtc_cancel']
handler.limit = 2

export default handler