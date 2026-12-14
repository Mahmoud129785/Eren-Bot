// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('../../core/eren-follow.js').then((m) => m.followSoon('core/eren-ui.js')).catch(() => {}) } catch {}
import fs from 'fs'
// ═══════════════════════════════════════════════════════════
//  core/eren-ui.js — نسخة مطابقة لشكل كانيكي (plugins/اوامر.js 55-145)
// ═══════════════════════════════════════════════════════════
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { DIV, FOOT } from '../../core/soso-compat.js'

export const UI_FOOTER = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'
export const UI_TITLE = '⌗╏الأوامــر'

const F = Object.fromEntries(Object.entries({ a: 'ᥲ', b: 'ᑲ', c: 'ᥴ', d: 'ժ', e: 'ᥱ', f: '𝖿', g: '𝗀', h: 'һ', i: '𝗂', j: 'ȷ', k: 'ƙ', l: 'ᥣ', m: 'm', n: 'ᥒ', o: '᥆', p: 'ρ', q: '𝗊', r: 'ꭇ', s: '᥉', t: '𝗍', u: 'ᥙ', v: '᥎', w: 'ᥕ', x: 'x', y: 'ᥡ', z: 'z' }))
export const font = (s) => String(s).replace(/[a-z]/gi, (c) => F[c.toLowerCase()] || c)
export const label = (s) => `⋄┄〘 ${font(s)} 〙┄⋄`

const prep = new Map()
// الميديا المرفوعة بتتخزن: أول عرض بيرفع الصورة مرة واحدة، وأي عرض بعد كده بيبعتها
// من غير رفع. نافذة إعادة الاستخدام 30 دقيقة (أقل بكتير من مدة بقاء ميديا واتساب)
// عشان الـid ما يبقاش قديم؛ ولو أي حاجة اترفضت بنرجع للرفع العادي.
export const MEDIA_REUSE_MS = 30 * 60e3
export async function prepLocalImage(conn, file, ttl = 3 * 3600e3) {
  const hit = prep.get(file)
  if (hit && hit.exp > Date.now()) return hit.v
  let uploaded = null
  // Baileys بينادي upload(filePath, opts) — لازم نمرر الاتنين، وإلا opts تبقى
  // undefined ويرمي: Cannot destructure property 'mediaType' of 'undefined'.
  const upload = async (filePath, opts) => { const r = await conn.waUploadToServer(filePath, opts); uploaded = r; return r }
  const v = await prepareWAMessageMedia({ image: { url: file } }, { upload })
  // prepareWAMessageMedia بيرجع directPath و mediaKey بس من غير url، فبنحط الـurl
  // اللي رجع من الرفع عشان الرسالة تبقى كاملة لو اتبعتت من الكاش.
  if (uploaded && uploaded.url && v && v.imageMessage && !v.imageMessage.url) v.imageMessage.url = uploaded.url
  prep.set(file, { v, exp: Date.now() + ttl, at: Date.now() })
  return v
}
// الميديا الجاهزة لو لسه في نافذة إعادة الاستخدام وصالحها كامل
export function reusableMedia(file) {
  const hit = prep.get(file)
  if (!hit || hit.exp <= Date.now()) return null
  if (Date.now() - (hit.at || 0) > MEDIA_REUSE_MS) return null
  const im = hit.v && hit.v.imageMessage
  if (!im || !im.url || !im.directPath || !im.mediaKey || !im.fileEncSha256 || !im.fileLength) return null
  return hit.v
}
// قراءة من الكاش من غير رفع: بترجع الصورة الجاهزة لو اترفعت قبل كده
export function peekPrep(file) {
  const hit = prep.get(file)
  return hit && hit.exp > Date.now() ? hit.v : null
}
// تدفئة الكاش في الخلفية: أول صفحة بترفع الصورة مرة واحدة، واللي بعدها بتلاقيها جاهزة
const warming = new Set()
export function warmPrep(conn, file, ttl = 3 * 3600e3) {
  if (peekPrep(file) || warming.has(file)) return
  warming.add(file)
  prepLocalImage(conn, file, ttl).catch(() => {}).finally(() => warming.delete(file))
}

export const quickReply = (text, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: String(text).slice(0, 24), id: String(id).slice(0, 200) }) })
export const ctaUrl = (text, url) => ({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: String(text).slice(0, 24), url, merchant_url: url }) })
export const singleSelect = (title, sections) => ({
  name: 'single_select',
  buttonParamsJson: JSON.stringify({
    title: String(title).slice(0, 24),
    sections: sections.slice(0, 30).map((s) => ({
      title: String(s.title).slice(0, 24),
      rows: (s.rows || []).slice(0, 30).map((r) => ({ header: String(r.header || '').slice(0, 24), title: String(r.title).slice(0, 24), description: String(r.description || '').slice(0, 72), id: String(r.id).slice(0, 200) })),
    })),
  }),
})

export async function sendInteractive(conn, jid, { text, buttons = [], select = null, image = null, quoted = null, mentions = null, footer = UI_FOOTER } = {}) {
  let media = null
  if (image) { try { media = await prepLocalImage(conn, image) } catch { media = null } }

  const flow = select ? [select, ...buttons] : buttons
  const message = {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          body: { text, subtitle: footer },
          header: media
            ? { title: footer, subtitle: footer, hasMediaAttachment: true, ...media }
            : { title: footer, hasMediaAttachment: false },
          contextInfo: { mentionedJid: mentions?.length ? mentions : quoted?.sender ? [quoted.sender] : [], isForwarded: false },
          nativeFlowMessage: {
            buttons: flow.slice(0, 8),
            messageParamsJson: JSON.stringify({
              limited_time_offer: { text: footer, url: global.channel || '', copy_code: '.اوامر', expiration_time: Date.now() + 86400000 },
              bottom_sheet: { in_thread_buttons_limit: 1, divider_indices: [1, 2, 3], list_title: footer, button_title: UI_TITLE },
              tap_target_configuration: { title: footer, description: 'ȷ᥆һᥲᥒ', canonical_url: global.channel || '', domain: 'whatsapp.com', button_index: 0 },
            }),
          },
        },
      },
    },
  }

  const log = (m) => { try { fs.appendFileSync('logs/ui.log', `[${new Date().toISOString()}] ${m}\n`) } catch {} }
  const inner = message.viewOnceMessage.message.interactiveMessage
  const attempts = [
    ['viewOnce+params', message],
    ['viewOnce-noparams', (() => { const c = JSON.parse(JSON.stringify(message)); delete c.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.messageParamsJson; return c })()],
    ['plain-interactive', { interactiveMessage: inner }],
  ]
  for (const [name, payload] of attempts) {
    try {
      const msg = generateWAMessageFromContent(jid, payload, { userJid: conn?.user?.jid, quoted: quoted?.message ? quoted : undefined })
      await conn.relayMessage(jid, msg.message, { messageId: msg.key.id })
      log('sent via ' + name)
      return true
    } catch (e) { log(name + ' FAILED: ' + (e?.message || e)) }
  }

  const rows = flow.map((b) => { try { const p = JSON.parse(b.buttonParamsJson); return `> *⌗╏${p.id || p.url || ''}*` } catch { return '' } }).filter(Boolean)
  const caption = rows.length ? `${text}\n\n${rows.join('\n')}` : String(text)
  try {
    if (image) await conn.sendMessage(jid, { image: { url: image }, caption }, quoted ? { quoted } : {})
    else await conn.sendMessage(jid, { text: caption }, quoted ? { quoted } : {})
  } catch { await conn.sendMessage(jid, { text: caption }) }
  return false
}

export { DIV, FOOT }
export default { sendInteractive, singleSelect, quickReply, ctaUrl, prepLocalImage, font, label, UI_FOOTER, UI_TITLE }
