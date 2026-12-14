// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/metareply.js')).catch(() => {}) } catch {}
// Meta native-flow results: wraps plain text results of selected commands into an
// interactive message with relevant buttons (again / copy / open link / menu).
// Falls back to the original plain message on any error.
import { AsyncLocalStorage } from 'async_hooks'
import { prepareWAMessageMedia } from '@whiskeysockets/baileys'
import { metaEnabled } from './meta.js'
import { AIRich } from './NIXCODE.js'
import { localizeContent } from '../core/autotr.js'

export const metaStore = new AsyncLocalStorage()

const F = Object.fromEntries(Object.entries({ a:'ᥲ',b:'ᑲ',c:'ᥴ',d:'ժ',e:'ᥱ',f:'𝖿',g:'𝗀',h:'һ',i:'𝗂',j:'ȷ',k:'ƙ',l:'ᥣ',m:'m',n:'ᥒ',o:'᥆',p:'ρ',q:'𝗊',r:'ꭇ',s:'᥉',t:'𝗍',u:'ᥙ',v:'᥎',w:'ᥕ',x:'x',y:'ᥡ',z:'z' }))
const font = (s) => s.replace(/[a-z]/gi, (c) => F[c.toLowerCase()] || c)
const label = (s) => `⋄┄〘 ${font(s)} 〙┄⋄`

// plugin tag groups that get a meta result (games, group admin, owner and menus are left alone)
const EXCLUDE = new Set(['owner', 'group', 'main', 'jadibot', 'system', 'game', 'العاب', 'admin'])
const SKIP_START = /^(\s*)(❌|⚠|⏳|🔍|🔎|⌛|\*?⌗╏(?:error|usage|example|searching|downloading|loading|please|wait|invalid))/i
const WAITING = /(searching|downloading|loading|please wait|processing|generating|uploading|جاري|انتظر)/i
const urlRe = /https?:\/\/[^\s)>\]]+/i

// Meta messages are opt-in: a plugin must set `handler.meta = true`
export function metaEligible(plugin) {
  return typeof plugin === 'function' && plugin.meta === true
}

function plainText(content) {
  if (!content || typeof content !== 'object') return null
  const keys = Object.keys(content).filter((k) => content[k] !== undefined)
  const ok = keys.every((k) => ['text', 'mentions'].includes(k))
  return ok && typeof content.text === 'string' ? content.text : null
}

function buildButtons(text, ctx) {
  const buttons = []
  const again = ((ctx.usedPrefix || '') + (ctx.command || '') + (ctx.text ? ' ' + ctx.text : '')).trim()
  const tags = [].concat(ctx.plugin?.tags || []).map(String)
  const url = text.match(urlRe)?.[0]
  if (url && url.length < 500) buttons.push({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: label('Open link 🔗'), url, merchant_url: url }) })
  if ((tags.includes('ai') || tags.includes('search') || tags.includes('tools')) && text.length <= 1500) {
    buttons.push({ name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: label('Copy 📋'), copy_code: text.replace(/\*/g, '').slice(0, 1500) }) })
  }
  if (again && again.length < 200 && !again.includes('\n')) buttons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label('Again 🔁'), id: again }) })
  buttons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label('Menu 📋'), id: '.اوامر' }) })
  return buttons.slice(0, 4)
}

function mediaOf(content) {
  if (!content || typeof content !== 'object') return null
  const keys = Object.keys(content).filter((k) => content[k] !== undefined)
  const kind = content.image ? 'image' : content.video ? 'video' : null
  if (!kind) return null
  if (!keys.every((k) => [kind, 'caption', 'mentions', 'mimetype', 'fileName', 'jpegThumbnail', 'viewOnce', 'gifPlayback'].includes(k))) return null
  if (typeof content.caption !== 'string' || content.caption.length < 10) return null
  const src = content[kind]
  if (!(Buffer.isBuffer(src) || (src && typeof src.url === 'string'))) return null
  return { kind, src, caption: content.caption }
}

// ───────── Meta rich response (core/meta.js types), mapped per command group ─────────
const mdBold = (t) => String(t).replace(/(?<!\*)\*(?!\*)([^*\n]+)\*(?!\*)/g, '**$1**')
;
const urls = (t) => [...new Set(t.match(/https?:\/\/[^\s)>\]]+/gi) || [])].slice(0, 5)
const kvRows = (t) => {
  const rows = []
  for (const line of t.split('\n')) {
    const mm = line.replace(/[*_`>]/g, '').replace(/⌗╏/g, '').match(/^\s*([^:：\n]{1,32})\s*[:：]\s*(.{1,120})$/)
    if (mm && !/^https?$/i.test(mm[1].trim())) rows.push([mm[1].trim(), mm[2].trim()])
  }
  return rows
}
function groupOf(plugin) {
  const tags = [].concat(plugin?.tags || []).map((t) => String(t).toLowerCase())
  for (const g of ['ai', 'search', 'internet', 'downloader', 'tools', 'econ', 'economy', 'xp', 'rpg', 'anime', 'islamic', 'fun']) if (tags.includes(g)) return g
  return 'other'
}
function buildRich(conn, text, ctx, media) {
  // AIRich (proven to render): text/code/table + suggestions, sent WITHOUT the bot node
  const g = groupOf(ctx.plugin)
  const r = new AIRich(conn)
  const again = ((ctx.usedPrefix || '') + (ctx.command || '') + (ctx.text ? ' ' + ctx.text : '')).trim()
  const mediaUrl = media && media.src && typeof media.src.url === 'string' && /^https?:/i.test(media.src.url) ? media.src.url : null
  const links = urls(text)
  const title = text.split('\n').find((l) => l.trim())?.replace(/[*_`>⌗╏]/g, '').trim().slice(0, 60) || 'ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍'
  const body = () => {
    if (text.includes('```')) {
      text.split(/```/).forEach((seg, i) => {
        if (i % 2 === 0) { if (seg.trim()) r.addText(mdBold(seg.trim())) }
        else { const nl = seg.indexOf('\n'); const hasLang = nl > 0 && nl < 20; r.addCode(hasLang ? seg.slice(0, nl).trim() || 'text' : 'text', (hasLang ? seg.slice(nl + 1) : seg).trim() || ' ') }
      })
    } else if (kvRows(text).length >= 2) {
      const rows = kvRows(text)
      const head = text.split('\n').find((l) => l.trim() && !/[:：]/.test(l))
      if (head) r.addText(mdBold(head.trim()))
      r.addTable([['Field', 'Value'], ...rows.slice(0, 15)])
    } else r.addText(mdBold(text))
  }
  body()
  const pills = []
  if (again && again.length < 80 && !again.includes('\n')) pills.push(again)
  pills.push('.اوامر')
  r.addSuggest(pills)
  return r
}

async function sendRich(conn, jid, text, ctx, media) {
  if (!metaEnabled(conn)) return null
  const r = buildRich(conn, text, ctx, media)
  const quoted = ctx.m
  const content = await r.build({ quoted })
  const id = await conn.relayMessage(jid, content, {})
  const mid = typeof id === 'string' ? id : id?.key?.id
  if (mid) {
    global.__richPending ??= new Map()
    global.__richPending.set(mid, { jid, text, quoted })
    setTimeout(() => global.__richPending.delete(mid), 60000)
  }
  return { key: { remoteJid: jid, fromMe: true, id: mid } }
}

async function sendMeta(conn, jid, text, ctx, mentions, media) {
  // 1) Meta rich response (markdown / code / table / sources / image / suggestions); no mentions inside
  if (!(mentions && mentions.length) && !(media && Buffer.isBuffer(media.src))) {
    try {
      const sent = await sendRich(conn, jid, text, ctx, media)
      if (sent) { ctx.kind = 'rich'; return sent }
    } catch (e) {
      console.error('[meta-reply] rich failed, using buttons:', e?.message)
    }
  }
  // 2) native-flow buttons fallback
  const m = ctx.m
  const contextInfo = { mentionedJid: mentions || [] }
  if (m?.key && m?.message) Object.assign(contextInfo, { stanzaId: m.key.id, participant: m.sender, quotedMessage: m.message })
  let header = { title: '', hasMediaAttachment: false }
  if (media) {
    const prepared = await prepareWAMessageMedia({ [media.kind]: media.src }, { upload: conn.waUploadToServer })
    header = { title: '', hasMediaAttachment: true, ...prepared }
  }
  const message = {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          header,
          body: { text },
          footer: { text: 'ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍' },
          contextInfo,
          nativeFlowMessage: { buttons: buildButtons(text, ctx) },
        },
      },
    },
  }
  const id = await conn.relayMessage(jid, message, {})
  return { key: { remoteJid: jid, fromMe: true, id: typeof id === 'string' ? id : id?.key?.id }, message }
}

export function installMetaReply(conn) {
  if (conn.__metaInstalled) return
  conn.__metaInstalled = true
  const origSend = conn.sendMessage.bind(conn)
  // WhatsApp rejected a rich message (ack error, e.g. 479): resend as plain text
  global.__richFallback = async (id, err) => {
    const p = global.__richPending?.get(id)
    if (!p) return
    global.__richPending.delete(id)
    console.log('[rich-fallback] ack', err, 'resending plain text for', id)
    if (p.fn) { try { await p.fn() } catch (e) { console.error('[rich-fallback] fn failed:', e?.message) } return }
    try { await origSend(p.jid, { text: p.text }, p.quoted ? { quoted: p.quoted } : {}) } catch (e) { console.error('[rich-fallback] failed:', e?.message) }
  }
  const origReply = conn.reply?.bind(conn)

  const tryMeta = async (jid, text, mentions, media) => {
    const ctx = metaStore.getStore()
    if (!ctx || ctx.used || !ctx.enabled) return false
    if (jid !== ctx.m?.chat) return false
    if (typeof text !== 'string' || text.length < 20 || text.length > 3500) return false
    if (SKIP_START.test(text) || WAITING.test(text.slice(0, 80))) return false
    ctx.used = true
    try {
      const sent = (await sendMeta(conn, jid, text, ctx, mentions, media)) || true
      console.log('[meta-reply] sent for', ctx.command, groupOf(ctx.plugin), ctx.kind || 'buttons', media ? '(media)' : '(text)')
      return sent
    } catch (e) {
      ctx.used = false
      ctx.enabled = false
      console.error('[meta-reply] fallback:', e?.message)
      return false
    }
  }

  conn.sendMessage = async (jid, content, ...rest) => {
    content = localizeContent(content)
    const t = plainText(content)
    if (t !== null) { const r = await tryMeta(jid, t, content.mentions); if (r) return r }
    const md = mediaOf(content)
    if (md) { const r = await tryMeta(jid, md.caption, content.mentions, md); if (r) return r }
    return origSend(jid, content, ...rest)
  }
  // conn.reply is non-writable: core/simple.js calls this hook at the top of reply()
  conn.__metaTry = (jid, text, options) => {
    if (typeof text !== 'string') return false
    if (options && !Object.keys(options).every((k) => ['mentions'].includes(k))) return false
    return tryMeta(jid, text, options?.mentions)
  }
}
export { buildRich }

// Sends code as a Meta code message (chunked); falls back to plain text on ack error.
export async function sendMetaCode(conn, m, code, { title = '', lang = 'javascript' } = {}) {
  code = String(code ?? '')
  const CH = 5000, MAX = 6
  const chunks = []
  for (let i = 0; i < code.length && chunks.length < MAX; i += CH) chunks.push(code.slice(i, i + CH))
  if (!chunks.length) chunks.push(' ')
  const sentLen = chunks.reduce((n, c) => n + c.length, 0)
  for (let i = 0; i < chunks.length; i++) {
    const r = new AIRich(conn)
    if (title) r.addText(`**${title}**${chunks.length > 1 ? ` (${i + 1}/${chunks.length})` : ''}`)
    r.addCode(lang, chunks[i])
    r.addSuggest(['.اوامر'])
    const content = await r.build({ quoted: m })
    const id = await conn.relayMessage(m.chat, content, {})
    const mid = typeof id === 'string' ? id : id?.key?.id
    if (mid) {
      global.__richPending ??= new Map()
      global.__richPending.set(mid, { jid: m.chat, text: chunks[i], quoted: m })
      setTimeout(() => global.__richPending.delete(mid), 60000)
    }
  }
  if (sentLen < code.length) await m.reply(code.slice(sentLen))
}
