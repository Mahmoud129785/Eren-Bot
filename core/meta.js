// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/meta.js')).catch(() => {}) } catch {}
// ═══════════════════════════════════════════════════════════
//  lib/meta.js — رسائل ميتا (Rich Response) بصيغة Builder
//  الاستعمال:
//    const r = new MetaRich().markdown('**مرحباً**').table([['ᥒᥲmᥱ','القيمة'],['أ','1']])
//    await sendMeta(conn, chat, r, { quoted: m, fallback: 'نص بديل' })
//  - إن لم تدعم نسخة المكتبة هذا النوع من الرسائل يُرسل النص البديل تلقائياً بدون أخطاء.
// ═══════════════════════════════════════════════════════════
import { logError } from './errlog.js'

const SINGLE = 'GenAISingleLayoutViewModel'
const HSCROLL = 'GenAIHScrollLayoutViewModel'
const ACTION_ROW = 'GenAIActionRowLayoutViewModel'

const single = (primitive) => ({ view_model: { primitive, __typename: SINGLE } })
const multi = (primitives, layout) => ({ view_model: { primitives, __typename: layout } })

export class MetaRich {
  constructor() {
    this.sections = []
    this.fallbackLines = [] // النص الذي يظهر في العملاء القديمة
    this.entityCounter = 0
  }

  _line(t) { if (t) this.fallbackLines.push(String(t)); return this }

  // نص عادي
  text(t) {
    this.sections.push(single({ text: String(t), __typename: 'GenAIMetadataTextPrimitive' }))
    return this._line(t)
  }

  // نص Markdown: **غامق** و - قوائم و =={تمييز}== مع روابط واقتباسات اختيارية
  markdown(t, inlineEntities) {
    const primitive = { text: String(t), __typename: 'GenAIMarkdownTextUXPrimitive' }
    if (inlineEntities?.length) primitive.inline_entities = inlineEntities
    this.sections.push(single(primitive))
    return this._line(String(t).replace(/\{\{\/?[A-Z]+_?\d+\}\}/g, ''))
  }

  // رابط داخل نص: marked بـ {{IE_n}}...{{/IE_n}}
  linkText(before, label, url, { trusted = true, after = '' } = {}) {
    const key = `IE_${this.entityCounter++}`
    return this.markdown(`${before}{{${key}}}${label}{{/${key}}}${after}`, [
      { key, metadata: { display_name: label, is_trusted: trusted, url, __typename: 'GenAIInlineLinkItem' } },
    ])
  }

  // اقتباس مرجعي [1] داخل النص
  citedText(parts) {
    // parts: [{text}, {cite:{id,url,title,name}}]
    let text = ''
    const entities = []
    for (const p of parts) {
      if (p.cite) {
        const key = `IE_${this.entityCounter++}`
        text += `{{${key}}}[${p.cite.id}]{{/${key}}}`
        entities.push({
          key,
          metadata: {
            reference_id: p.cite.id, reference_url: p.cite.url, reference_title: p.cite.title,
            reference_display_name: p.cite.name || p.cite.url,
            sources: p.cite.sources || [], __typename: 'GenAISearchCitationItem',
          },
        })
      } else text += p.text
    }
    return this.markdown(text, entities)
  }

  // صورة أو فيديو
  image(url, mime = 'image/jpeg') {
    this.sections.push(single({ media: { url, mime_type: mime }, imagine_type: 'IMAGE', status: { status: 'READY' }, __typename: 'GenAIImaginePrimitive' }))
    return this
  }
  video(url, { mime = 'video/mp4', duration = 10 } = {}) {
    this.sections.push(single({ media: { url, mime_type: mime, duration }, imagine_type: 'ANIMATE', status: { status: 'READY' }, __typename: 'GenAIImaginePrimitive' }))
    return this
  }

  // كود: blocks = نص واحد أو [{content, type: KEYWORD|STR|DEFAULT|...}]
  code(language, blocks) {
    const code_blocks = typeof blocks === 'string' ? [{ content: blocks, type: 'DEFAULT' }] : blocks
    this.sections.push(single({ language, code_blocks, __typename: 'GenAICodeUXPrimitive' }))
    return this._line(code_blocks.map(b => b.content).join(''))
  }

  // جدول: الصف الأول رأس الجدول
  table(rows) {
    this.sections.push(single({
      rows: rows.map((cells, i) => ({ is_header: i === 0, cells: cells.map(String) })),
      __typename: 'GenATableUXPrimitive',
    }))
    return this._line(rows.map(r => r.join(' | ')).join('\n'))
  }

  // مصادر البحث
  sources(list, engine) {
    const sources = list.map(s => ({
      source_type: 'THIRD_PARTY', source_display_name: s.name, source_subtitle: s.subtitle || '', source_url: s.url,
      ...(s.favicon ? { favicon: { url: s.favicon, mime_type: 'image/jpeg', width: 16, height: 16 } } : {}),
    }))
    this.sections.push(single({ sources, ...(engine ? { search_engine: engine } : {}), __typename: 'GenAISearchResultPrimitive' }))
    return this._line(list.map(s => `${s.name}: ${s.url}`).join('\n'))
  }

  // منتج واحد أو عدة منتجات (تمرير أفقي)
  product(p) { this.sections.push(single(this._product(p))); return this._line(`${p.title} ${p.price || ''}`) }
  products(list) { this.sections.push(multi(list.map(p => this._product(p)), HSCROLL)); return this._line(list.map(p => `${p.title} ${p.price || ''}`).join('\n')) }
  _product(p) {
    return {
      title: p.title, brand: p.brand || '', price: p.price || '', sale_price: p.sale_price || '',
      product_url: p.url, image: { url: p.image }, __typename: 'GenAIProductItemCardPrimitive',
    }
  }

  // ريلز (تمرير أفقي)
  reels(list) {
    this.sections.push(multi(list.map(r => ({
      reels_url: r.url, thumbnail_url: r.thumbnail, creator: r.creator, avatar_url: r.avatar || r.thumbnail,
      reels_title: r.title, likes_count: r.likes || 0, shares_count: r.shares || 0, view_count: r.views || 0,
      reel_source: r.source || 'IG', is_verified: !!r.verified, __typename: 'GenAIReelPrimitive',
    })), HSCROLL))
    return this._line(list.map(r => `${r.title}: ${r.url}`).join('\n'))
  }

  // منشورات (تمرير أفقي أو واحد)
  posts(list) {
    const prim = list.map(p => ({
      title: p.title, subtitle: p.subtitle || '', username: p.username, profile_picture_url: p.avatar, is_verified: !!p.verified,
      thumbnail_url: p.thumbnail, post_caption: p.caption || '', likes_count: p.likes || 0, comments_count: p.comments || 0,
      shares_count: p.shares || 0, post_url: p.url, post_deeplink: p.url, source_app: p.app || 'INSTAGRAM',
      footer_label: p.footer || 'IG', footer_icon: p.thumbnail, is_carousel: !!p.carousel,
      orientation: p.orientation || 'PORTRAIT', post_type: p.type || 'PHOTO', __typename: 'GenAIPostPrimitive',
    }))
    this.sections.push(prim.length === 1 ? single(prim[0]) : multi(prim, HSCROLL))
    return this._line(list.map(p => `${p.title}: ${p.url}`).join('\n'))
  }

  // أزرار اقتراحات سريعة
  suggestions(list) {
    this.sections.push(multi(list.map(t => ({ prompt_text: t, prompt_type: 'SUGGESTED_PROMPT', __typename: 'GenAIFollowUpSuggestionPillPrimitive' })), ACTION_ROW))
    return this
  }

  // محتوى الرسالة الكامل (بدون التغليف)
  build(id = `meta-${Date.now()}`) {
    return { response_id: id, sections: this.sections }
  }
}

// ───────────── الإرسال ─────────────
export function buildMetaMessage(rich, { quoted, id } = {}) {
  const lines = rich.fallbackLines.length ? rich.fallbackLines : ['…']
  const contextInfo = {
    mentionedJid: [], groupMentions: [], statusAttributions: [],
    ...(quoted ? { stanzaId: quoted.id || quoted.key?.id, participant: quoted.sender, remoteJid: quoted.chat } : {}),
    forwardingScore: 1, isForwarded: true,
    forwardedAiBotMessageInfo: { botJid: '0@bot' }, forwardOrigin: 4,
  }
  return {
    messageContextInfo: {
      threadId: [],
      deviceListMetadata: { senderKeyIndexes: [], recipientKeyIndexes: [] },
      deviceListMetadataVersion: 2,
      botMetadata: { messageDisclaimerText: '', richResponseSourcesMetadata: { sources: [] } },
    },
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          submessages: lines.slice(0, 12).map(t => ({ messageType: 2, messageText: t })),
          messageType: 1,
          unifiedResponse: { data: Buffer.from(JSON.stringify(rich.build(id))).toString('base64') },
          contextInfo,
        },
      },
    },
  }
}

// هل رسائل ميتا مفعّلة لهذا البوت؟ (تعطيل: .اقفل ميتا)
export function metaEnabled(conn) {
  return global.db?.data?.settings?.[conn?.user?.jid]?.metaMessages !== false
}

// يرسل رسالة ميتا؛ عند الفشل يرسل fallback (نص) ويعيد null
// silent: لا ترسل نصاً بديلاً عند الفشل
export async function sendMeta(conn, chat, rich, { quoted, fallback, id, silent } = {}) {
  if (!metaEnabled(conn)) {
    if (silent) return null
    const t = fallback || rich.fallbackLines.join('\n')
    return t ? conn.sendMessage(chat, { text: t }, quoted ? { quoted } : {}) : null
  }
  try {
    const content = buildMetaMessage(rich, { quoted, id })
    return await conn.relayMessage(chat, content, {})
  } catch (e) {
    logError('meta-send', e)
    if (silent) return null
    const text = fallback || rich.fallbackLines.join('\n')
    if (!text) return null
    try { return await conn.sendMessage(chat, { text }, quoted ? { quoted } : {}) } catch (e2) { logError('meta-fallback', e2) }
    return null
  }
}

// للإضافات الموجودة: يحاول إرسال رسالة ميتا ويعيد true إن نجح،
// وإلا يعيد false لتكمل الإضافة مسارها القديم (لا تتغير نتيجتها عند الفشل).
export async function tryMeta(conn, chat, build, { quoted, id } = {}) {
  if (!metaEnabled(conn)) return false
  try {
    const rich = new MetaRich()
    build(rich)
    await conn.relayMessage(chat, buildMetaMessage(rich, { quoted, id }), {})
    return true
  } catch (e) {
    logError('meta-try', e)
    return false
  }
}

export default { MetaRich, sendMeta, buildMetaMessage, tryMeta, metaEnabled }
