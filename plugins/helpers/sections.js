import { fileURLToPath } from 'node:url'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { singleSelect, prepLocalImage, reusableMedia } from './interactive.js'
import { channelLine } from '../../core/channel.js'
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'

export function sectionPage(secId, sec, groups = null) {
  const command = `ق${secId}`
  const handler = async (m, { conn }) => {
    const tag = '@' + String(m.sender).split('@')[0]
    const bodyText = sec.rows.map(([n, d]) => d ? `*⌗╏${n}*\n> *⌗╏${d}*` : `*⌗╏${n}*`).join('\n\n')
    // صورة القسم من assets/eren — بتتبعت مع كل صفحة، ولو فشل تحميلها الصفحة تكمل نص
    const imgPath = sectionImage(secId)
    const isSheet = !!groups
    // الصورة بتتحضر مرة واحدة لكل صورة وبتتخزن 3 ساعات. صفحة الأزرار محتاجة الصورة
    // جاهزة في الهيدر، والصفحة العادية بتبعت الصورة من الكاش من غير رفع تاني.
    let media = null
    if (isSheet) {
      try { media = await prepLocalImage(conn, imgPath) } catch (e) { console.error('[eren-sections] image failed:', e?.message) }
    }
    const msg = `${D}
  *⌗╏أهلاً ${tag} في قسم ${sec.title}*
  ${D}
  *قايمــة القســم*

  ${bodyText}
  ${D}
  ${F}
  ${channelLine()}
  ${D}`
    if (isSheet) {
      const sections = groups.map(g => ({
        title: g.title,
        rows: g.names.map(n => ({ title: n, description: '', id: '.' + n })),
      }))
      try {
        const payload = {
          viewOnceMessage: { message: { interactiveMessage: {
            body: { text: msg },
            header: media ? { title: 'قسم الصور', hasMediaAttachment: true, ...media } : { title: 'قسم الصور', hasMediaAttachment: false },
            nativeFlowMessage: { buttons: [singleSelect('الأقسام', sections)] },
          } } },
        }
        const wam = generateWAMessageFromContent(m.chat, payload, { userJid: conn.user?.jid, quoted: m })
        await conn.relayMessage(m.chat, wam.message, { messageId: wam.key.id })
        return
      } catch (e) {
        console.error('[eren-sections] sheet rejected, text fallback:', (e && e.message) || e)
      }
    }
    const tSend = Date.now()
    // الصورة بتترفع مرة واحدة لكل 30 دقيقة وبتتخزن؛ كل عرض بعد كده بيبعت نفس الميديا
    // بالكابشن الجديد من غير رفع خالص. لو الرفع أو الإرسال اترفض، بنرجع للإرسال العادي.
    let sendMedia = reusableMedia(imgPath)
    const wasCached = !!sendMedia
    if (!sendMedia) { try { sendMedia = await prepLocalImage(conn, imgPath) } catch (e) { console.error('[eren-sections] prep failed:', e?.message); sendMedia = null } }
    if (!sendMedia || !sendMedia.imageMessage) console.error('[eren-sections] no prepared media, plain send')
    if (sendMedia && sendMedia.imageMessage) {
      try {
        const wam = generateWAMessageFromContent(m.chat, {
          imageMessage: { ...sendMedia.imageMessage, caption: msg, contextInfo: { mentionedJid: [m.sender], isForwarded: false } },
        }, { userJid: conn.user?.jid, quoted: m })
        await conn.relayMessage(m.chat, wam.message, { messageId: wam.key.id })
        console.log(`[sect] ${command} media-relay ${Date.now() - tSend}ms (cached=${wasCached})`)
        return
      } catch (e) { console.error('[eren-sections] media relay rejected, normal send:', e?.message) }
    }
    try { await conn.sendMessage(m.chat, { image: { url: imgPath }, caption: msg, mentions: [m.sender] }) }
    catch { try { await conn.sendMessage(m.chat, { image: { url: imgPath }, caption: msg }) } catch { await conn.sendMessage(m.chat, { text: msg }) } }
    console.log(`[sect] ${command} upload+send ${Date.now() - tSend}ms`)
  }
  handler.command = command
  handler.tags = ['sections']
  return handler
}

const SECTION_IMAGES = {
  '1': 'e01', '2': 'e02', '3': 'e03', '4': 'e04', '5': 'e05', '6': 'e06',
  '7': 'e07', '8': 'e08', '9': 'e09', '10': 'e10', '11': 'e11', '12': 'e12',
  '0': 'hero',
}
const sectionImage = (id) => fileURLToPath(new URL('../../assets/eren/' + (SECTION_IMAGES[Number(id)] || 'hero') + '.jpg', import.meta.url))
