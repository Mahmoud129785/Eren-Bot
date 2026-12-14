import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import * as J from '../core/jid.js'
import { MetaRich, sendMeta } from '../core/meta.js'
import { logError } from '../core/errlog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const MEDIA_DIR = path.join(__dirname, '../data/antidelete')

// ───────────── إعدادات الحماية من التضخم ─────────────
const MAX_MESSAGES = 4000            // أقصى عدد رسائل محفوظة
const TTL_MS = 12 * 60 * 60 * 1000   // مدة الاحتفاظ بالرسالة (12 ساعة)
const MAX_TEXT = 4000                // أقصى طول نص محفوظ للرسالة
const MAX_FILE = 25 * 1024 * 1024    // أقصى حجم وسائط يُحفظ للملف الواحد
const MAX_DISK = 300 * 1024 * 1024   // أقصى مجموع الوسائط على القرص

// ───────────── الزخرفة الموحدة ─────────────
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const E = '🪽'
const L = (t, e = E) => `\u200f*⌗╏${t}*`
const KV = (k, v, e = E) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const box = (...l) => [SEP, ...l, SEP].join('\n')

// المخزن يبقى عبر إعادة تحميل الإضافة
const store = global.__antidelStore || (global.__antidelStore = new Map())
const disk = global.__antidelDisk || (global.__antidelDisk = { bytes: 0 })
const CFG_FILE = path.join(MEDIA_DIR, 'config.json')
const IDX_FILE = path.join(MEDIA_DIR, 'index.json')
const state = global.__antidelState || (global.__antidelState = (() => {
  let on = false
  try { on = !!JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')).on } catch { }
  return { on, dirty: false, timer: null, loaded: false }
})())
function saveCfg() { try { fs.mkdirSync(MEDIA_DIR, { recursive: true }); fs.writeFileSync(CFG_FILE, JSON.stringify({ on: state.on })) } catch { } }
function saveIndex() {
  state.dirty = false
  try {
    fs.mkdirSync(MEDIA_DIR, { recursive: true })
    fs.writeFileSync(IDX_FILE, JSON.stringify([...store].map(([id, v]) => [id, v])))
  } catch { }
}
function markDirty() {
  state.dirty = true
  if (!state.timer) { state.timer = setInterval(() => { if (state.dirty) saveIndex() }, 30000); state.timer.unref?.() }
}
// تحميل الفهرس بعد إعادة التشغيل + تنظيف ملفات يتيمة أو منتهية
if (!state.loaded) {
  state.loaded = true
  try {
    const now = Date.now()
    const known = new Set()
    for (const [id, v] of JSON.parse(fs.readFileSync(IDX_FILE, 'utf8'))) {
      if (now - v.ts > TTL_MS) continue
      if (v.file) { try { const st = fs.statSync(v.file); disk.bytes += st.size; known.add(path.basename(v.file)) } catch { v.file = '' } }
      store.set(id, v)
    }
    for (const f of fs.readdirSync(MEDIA_DIR)) {
      if (f === 'config.json' || f === 'index.json') continue
      if (!known.has(f)) { try { fs.unlinkSync(path.join(MEDIA_DIR, f)) } catch { } }
    }
  } catch { }
}
global.__antidelSet = (v) => { state.on = !!v; saveCfg() }
const devJid = () => String((global.owner && global.owner[0]) || '').replace(/[^0-9]/g, '') + '@s.whatsapp.net'
const KINDS = { contactMessage: 'جهة اتصال', contactsArrayMessage: 'جهات اتصال', locationMessage: 'موقع', liveLocationMessage: 'موقع مباشر', pollCreationMessage: 'استطلاع', pollCreationMessageV3: 'استطلاع', ptvMessage: 'فيديو دائري' }

const MEDIA = {
  imageMessage: { kind: 'image', ext: 'jpg', label: 'صورة' },
  videoMessage: { kind: 'video', ext: 'mp4', label: 'فيديو' },
  audioMessage: { kind: 'audio', ext: 'mp3', label: 'صوت' },
  stickerMessage: { kind: 'sticker', ext: 'webp', label: 'ملصق' },
  documentMessage: { kind: 'document', ext: 'bin', label: 'ملف' },
}
const WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage']

// فك الأغلفة (مؤقتة / عرض لمرة واحدة) مع معرفة هل الرسالة عرض-لمرة-واحدة
function unwrap(message) {
  let msg = message || {}
  let viewOnce = false
  for (let i = 0; i < 6; i++) {
    const w = WRAPPERS.find(k => msg?.[k]?.message)
    if (!w) break
    if (w.startsWith('viewOnce')) viewOnce = true
    msg = msg[w].message
  }
  const type = Object.keys(msg).find(k => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage')
  if (type && msg[type]?.viewOnce) viewOnce = true
  return { msg, type, viewOnce }
}

async function toBuffer(node, kind) {
  const stream = await downloadContentFromMessage(node, kind)
  const chunks = []
  let size = 0
  for await (const c of stream) {
    size += c.length
    if (size > MAX_FILE) throw new Error('too-big')
    chunks.push(c)
  }
  return Buffer.concat(chunks)
}

function prune() {
  const now = Date.now()
  for (const [id, v] of store) {
    if (now - v.ts > TTL_MS || store.size > MAX_MESSAGES) dropEntry(id)
    else if (store.size <= MAX_MESSAGES) break
  }
}
function dropEntry(id) {
  const v = store.get(id)
  if (v?.file) { try { const st = fs.statSync(v.file); disk.bytes = Math.max(0, disk.bytes - st.size); fs.unlinkSync(v.file) } catch { } }
  store.delete(id)
}

// وقت بتوقيت القاهرة
const nowText = () => new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', hour12: true, dateStyle: 'short', timeStyle: 'medium' })

async function nameOf(conn, jid) {
  const pn = J.toPn(jid)
  const name = await Promise.resolve().then(() => conn.getName(pn)).catch(() => '')
  const num = J.isLid(pn) ? 'حساب باليوزر' : '+' + J.userOf(pn)
  return name && name !== 'مستخدم' && !/^\+?\d+$/.test(name) ? `${name} (${num})` : num
}

const ownerChat = () => devJid()

// ───────────── التخزين ─────────────
async function keep(conn, m, chat) {
  const id = m.key?.id
  if (!id || store.has(id) || m.fromMe) return
  const { msg, type, viewOnce } = unwrap(m.message)
  if (!type || ['reactionMessage', 'protocolMessage', 'pollUpdateMessage', 'senderKeyDistributionMessage', 'messageContextInfo'].includes(type)) return
  const node = msg[type]
  const text = msg.conversation || node?.text || node?.caption || ''
  const media = MEDIA[type]
  const entry = { text: String(text || '').slice(0, MAX_TEXT), type: media?.label || KINDS[type] || 'نص', sender: m.sender, chat: m.chat, isGroup: m.isGroup, ts: Date.now(), sentAt: (Number(m.messageTimestamp) || 0) * 1000 || Date.now(), file: '', kind: media?.kind || '', viewOnce }

  if (media && node?.directPath !== undefined && (Number(node.fileLength) || 0) <= MAX_FILE && disk.bytes < MAX_DISK) {
    try {
      const buf = await toBuffer(node, media.kind)
      fs.mkdirSync(MEDIA_DIR, { recursive: true })
      let ext = media.ext
      if (type === 'audioMessage') ext = /ogg|opus/.test(node.mimetype || '') ? 'ogg' : 'mp3'
      if (type === 'documentMessage') ext = (node.fileName || '').split('.').pop() || 'bin'
      entry.file = path.join(MEDIA_DIR, `${id}.${ext}`)
      fs.writeFileSync(entry.file, buf)
      disk.bytes += buf.length
      entry.mimetype = node.mimetype
      entry.fileName = node.fileName
      entry.ptt = !!node.ptt
    } catch (e) {
      if (e?.message !== 'too-big') logError('antidel-download', e)
    }
  }
  store.set(id, entry)
  markDirty()
  prune()

  // مضاد العرض لمرة واحدة: أرسل نسخة لرقم البوت فوراً
  if (viewOnce && entry.file && (entry.kind === 'image' || entry.kind === 'video')) {
    try {
      const who = await nameOf(conn, m.sender)
      await conn.sendMessage(ownerChat(), {
        [entry.kind]: fs.readFileSync(entry.file),
        caption: [SEP, L('منع العرض مرة واحدة'), KV('الــمرسل', who), KV('المكان', await placeOf(conn, entry)), ...(text ? [Q(text)] : []), SEP].join('\n'),
      })
    } catch (e) { logError('antidel-viewonce', e) }
  }
}

async function placeOf(conn, orig) {
  if (orig.isGroup) return (await Promise.resolve().then(() => conn.getName(orig.chat)).catch(() => '')) || 'مجموعة'
  return 'الشات الخاص' + (await nameOf(conn, orig.chat).catch(() => ''))
}
const fmt = (ms) => new Date(ms).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', hour12: true, dateStyle: 'short', timeStyle: 'medium' })

// ───────────── التقرير عند الحذف ─────────────
async function report(conn, m) {
  const id = m.msg?.key?.id
  const orig = id && store.get(id)
  if (!orig) return
  const deleter = m.sender
  // حذف البوت نفسه فقط لا يُبلَّغ عنه (حذف المطور يُبلَّغ)
  if (m.fromMe || J.isMe(conn, deleter)) { dropEntry(id); return }

  const [delName, senderName] = await Promise.all([nameOf(conn, deleter), nameOf(conn, orig.sender)])
  const place = await placeOf(conn, orig)
  const rows = [
    ['الحقل', 'القيمة'],
    ['اتمسحت بواسطة', delName],
    ['المرسل', senderName],
    ['المكان', place],
    ['النوع', orig.type + (orig.viewOnce ? ' (᥆ᥒᥴᥱ)' : '')],
    ['وقت الإرسال', fmt(orig.sentAt || orig.ts)],
    ['وقت الحذف', nowText()],
  ]
  const rich = new MetaRich().markdown('تقرير رسالة ممسوحة').table(rows)
  if (orig.text) rich.markdown(`**نــص الرسالـــة:**\n${orig.text}`)
  const fallback = box(
    L('تقرير رسالة ممسوحة'), KV('اتمسحت بواسطة', delName), KV('المرسل', senderName),
    KV('المكان', place), KV('النوع', orig.type), KV('وقت الإرسال', fmt(orig.sentAt || orig.ts)), KV('وقت الحذف', nowText()),
    ...(orig.text ? [Q(orig.text.slice(0, 1500))] : []),
  )
  const to = ownerChat()
  await sendMeta(conn, to, rich, { fallback })

  if (orig.file && fs.existsSync(orig.file)) {
    try {
      const data = fs.readFileSync(orig.file)
      const caption = [SEP, L(`${orig.type} محذوف`), KV('المرسل', senderName), SEP].join('\n')
      if (orig.kind === 'image') await conn.sendMessage(to, { image: data, caption })
      else if (orig.kind === 'video') await conn.sendMessage(to, { video: data, caption })
      else if (orig.kind === 'sticker') await conn.sendMessage(to, { sticker: data })
      else if (orig.kind === 'audio') await conn.sendMessage(to, { audio: data, mimetype: orig.mimetype || 'audio/mpeg', ptt: orig.ptt })
      else if (orig.kind === 'document') await conn.sendMessage(to, { document: data, mimetype: orig.mimetype || 'application/octet-stream', fileName: orig.fileName || 'file', caption })
    } catch (e) {
      logError('antidel-media', e)
      await conn.sendMessage(to, { text: box(L('مقدرتش أبعت الميديا الممسوحة')) }).catch(() => { })
    }
  }
  dropEntry(id)
  markDirty()
}

const isRevoke = t => t === 0 || t === 'REVOKE'

let handler = async (m, { conn, args = [], usedPrefix = '.', command, isOwner, isROwner }) => {
  if (!(isOwner || isROwner)) return m.reply(box(L('الأمر ده للمالك بس')))
  const arg = String(args[0] || '').toLowerCase()
  if (['تفعيل', 'on', 'enable'].includes(arg)) { state.on = true; saveCfg() }
  else if (['تعطيل', 'off', 'disable'].includes(arg)) { state.on = false; saveCfg() }
  return m.reply(box(
    L('منع الحذف'),
    KV('الحــالة', state.on ? 'مفــعّل' : 'معــطّل'),
    KV('رسائل محفوظة', store.size),
    KV('حجم الوسائط', `${(disk.bytes / 1048576).toFixed(1)} MB`),
    KV('مدة الحفظ', `${TTL_MS / 3600000} ساعة`),
    Q('أي رسالة بتتمسح بتتحول للشات الخاص بيك'),
    KV('التفعيل', `${usedPrefix}${command} تفعيـــل`),
    KV('التعطيل', `${usedPrefix}${command} تعطيـــل`),
  ))
}

// خطاف خام: يعمل لكل رسالة
handler.raw = async function (m, { conn, chat }) {
  if (!(state.on || chat?.delete) || !m.key?.id) return
  if (m.mtype === 'protocolMessage') {
    if (isRevoke(m.msg?.type) && m.msg?.key) await report(conn, m)
    return
  }
  await keep(conn, m, chat)
}

handler.help = ['مضاد-الحذف']
handler.tags = ['owner','section10']
handler.owner = true
handler.command = /^(مضاد-الحذف|مضاد_الحذف|antidelete)$/i

export default handler
