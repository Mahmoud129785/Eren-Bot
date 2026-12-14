// plugins/meta.js
//  جميع أنظمة Meta AI في أمر واحد

import { generateWAMessageFromContent } from '@whiskeysockets/baileys';

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // عرض القائمة الرئيسية
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    if (!text || text === 'قائمة') {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏*
*⌗╏اسمـــي ديابلـــو*
*⌗╏أنــا خـــادم Johan*
*⌗╏*
> *⌗╏أنظمـــة متــا ᥲ𝗂*
*⌗╏*
*⌗╏ᥴһ᥆᥆᥉ᥱ ᥲ ᥉ᥡ᥉𝗍ᥱm*
*⌗╏*
*⌗╏1 جينـــاي - نصـــوص متقدمـــة*
*⌗╏2 ريــش - نصـــوص غنيـــة*
*⌗╏3 بتــن - أيـــزر تفاعليـــة*
*⌗╏4 كاروسيـــل - صــور متحركـــة*
*⌗╏5 ايريـــش - محتـــوى غنــي*
*⌗╏6 ادفانســـد - نظـــام شامـــل*
*⌗╏7 فيديـــو - عــرض فيديوهـــات*
*⌗╏8 برودكـــت - عــرض منتجـــات*
*⌗╏9 سيـــارش - نتائـــج بحــث*
*⌗╏بوســـت - منشـــورات*
*⌗╏1 1 ريــل - ريلـــز*
*⌗╏1 2 تيبـــل - جـــداول متقدمـــة*
*⌗╏1 3 كــود - كــود برمجـــي*
*⌗╏*
*⌗╏ᥙ᥉ᥲ𝗀ᥱ : ${usedPrefix + command} <᥉ᥡ᥉𝗍ᥱm> <𝗍ᥱx𝗍>*
*⌗╏مثـــال : ${usedPrefix + command} gemini hello*
*⌗╏*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // استخراج النظام والنص
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    const argsArray = text.split(' ')
    const systemType = argsArray[0].toLowerCase()
    const inputText = argsArray.slice(1).join(' ') || 'نــص تجريبــي'

    if (!inputText) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏*
*اكتـــب النـــص بعــد الأمـــر*
*⌗╏مثـــال : ${usedPrefix + command} gemini hello*
*⌗╏*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    await m.react('');

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // بناء الأقسام حسب النظام
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    let sections = []

    switch (systemType) {
        case 'جيناي':
        case 'genai':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { text: `**نص متقدم**\n*- نقطة 1*\n*- نقطة 2*\n*=={تظليل}==*`, __typename: "GenAIMarkdownTextUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitives: [ { prompt_text: "*اشرح أكتر*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *لخص*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *ترجم*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" } ], __typename: "GenAIActionRowLayoutViewModel" } }
            ]
            break

        case 'ريش':
        case 'rich':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { text: ` *نص غني مع تنسيقات متعددة*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { rows: [ { is_header: true, cells: ["الميزة", "الحالة"] }, { is_header: false, cells: ["نــص منســق", ""] }, { is_header: false, cells: ["تنسيق", ""] } ], __typename: "GenATableUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'بتن':
        case 'buttons':
            await m.react('')
            const interactiveMessage = {
                body: { text: ` *${inputText}*\n\n *اختـــر مــن الـــأزرار أدنـــاه:*` },
                footer: { text: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*' },
                nativeFlowMessage: {
                    buttons: [
                        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: ' نعم', id: '.نعم' }) },
                        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: ' لا', id: '.لا' }) },
                        { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: ' رابط', url: 'https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C' }) }
                    ]
                }
            }
            const msg = generateWAMessageFromContent(m.chat, { interactiveMessage }, { userJid: conn.user.id, quoted: m })
            await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
            await m.react('')
            return

        case 'كاروسيل':
        case 'carousel':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { media: { url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", mime_type: "image/jpeg" }, imagine_type: "IMAGE", status: { status: "READY" }, __typename: "GenAIImaginePrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { media: { url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", mime_type: "image/jpeg" }, imagine_type: "IMAGE", status: { status: "READY" }, __typename: "GenAIImaginePrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'ايريش':
        case 'airich':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { text: `**تحليل متقدم**\n*- الذكاء الاصطناعي هو مجال يهدف إلى إنشاء أنظمة قادرة على التعلم والتفكير*`, __typename: "GenAIMarkdownTextUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { language: "javascript", code_blocks: [ { content: "const", type: "KEYWORD" }, { content: " ai = ", type: "DEFAULT" }, { content: "'intelligent'", type: "STR" } ], __typename: "GenAICodeUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitives: [ { prompt_text: "*اشرح أكتر*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *تطبيقات*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *مستقبل*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" } ], __typename: "GenAIActionRowLayoutViewModel" } }
            ]
            break

        case 'ادفانسد':
        case 'advanced':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { text: `**نظام متقدم شامل**\n*- يحتوي على جميع أنواع التنسيقات*\n*- نص عادي + ماركداون + كود + جداول*`, __typename: "GenAIMarkdownTextUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { language: "javascript", code_blocks: [ { content: "function", type: "KEYWORD" }, { content: " hello() {\n  return ", type: "DEFAULT" }, { content: "'world'", type: "STR" }, { content: "\n}", type: "DEFAULT" } ], __typename: "GenAICodeUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { rows: [ { is_header: true, cells: ["الميزة", "الحالة"] }, { is_header: false, cells: ["نص", ""] }, { is_header: false, cells: ["كود", ""] }, { is_header: false, cells: ["جدول", ""] } ], __typename: "GenATableUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitives: [ { prompt_text: " *تفاصيل*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *أمثلة*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" }, { prompt_text: " *مصادر*", prompt_type: "SUGGESTED_PROMPT", __typename: "GenAIFollowUpSuggestionPillPrimitive" } ], __typename: "GenAIActionRowLayoutViewModel" } }
            ]
            break

        case 'فيديو':
        case 'video':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { media: { url: "https://d.tmpfile.link/public/2026-05-31/ebe18381-5817-43d5-8c59-a521b6bfbedb/file_1780256133567.mp4", mime_type: "video/mp4", duration: 10 }, imagine_type: "ANIMATE", status: { status: "READY" }, __typename: "GenAIImaginePrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { text: ` *وصــف:* ${inputText}`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'برودكت':
        case 'product':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { title: inputText, brand: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", price: "$99.99", sale_price: "$79.99", product_url: "https://example.com", image: { url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg" }, __typename: "GenAIProductItemCardPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'سيارش':
        case 'search':
            sections = [
                { view_model: { primitive: { text: ` *نتائـــج بحــث عــن: ${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { sources: [ { source_type: "THIRD_PARTY", source_display_name: "Google", source_subtitle: "نتايج البحث", source_url: "https://google.com/search?q=" + encodeURIComponent(inputText), favicon: { url: "https://www.google.com/s2/favicons?domain=google.com&sz=80", width: 80, height: 80 } }, { source_type: "THIRD_PARTY", source_display_name: "Wikipedia", source_subtitle: "موسوعــة المعرفــة", source_url: "https://wikipedia.org/wiki/" + encodeURIComponent(inputText), favicon: { url: "https://www.google.com/s2/favicons?domain=wikipedia.org&sz=80", width: 80, height: 80 } } ], search_engine: "MASE", __typename: "GenAISearchResultPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'بوست':
        case 'post':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { title: inputText, username: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", profile_picture_url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", is_verified: true, thumbnail_url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", post_caption: "*ده بوســت تجريبــي مــن بوت Tanjiro*", likes_count: 999, comments_count: 45, shares_count: 90, post_url: "https://instagram.com/p/123", source_app: "INSTAGRAM", footer_label: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", orientation: "PORTRAIT", post_type: "PHOTO", __typename: "GenAIPostPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'ريل':
        case 'reel':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { reels_url: "https://example.com/reel", thumbnail_url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", creator: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", avatar_url: "https://i.pinimg.com/originals/23/9e/69/239e69f8446499b2a903a1d9df4bfdb1.jpg", reels_title: inputText, likes_count: 9999, shares_count: 500, view_count: 99999, reel_source: "IG", is_verified: true, __typename: "GenAIReelPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'تيبل':
        case 'table':
            sections = [
                { view_model: { primitive: { text: ` *${inputText}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { rows: [ { is_header: true, cells: ["الميزة", "القيمة", "الحالة"] }, { is_header: false, cells: ["ᥒᥲmᥱ", "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", ""] }, { is_header: false, cells: ["المطور", "Johan", ""] }, { is_header: false, cells: ["الإصدار", "1.0.0", ""] }, { is_header: false, cells: ["اللغة", "العربية", ""] } ], __typename: "GenATableUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        case 'كود':
        case 'code':
            const codeBlocks = inputText.split('\n').map(line => {
                const t = line.trim()
                let type = 'DEFAULT'
                if (t.startsWith('//') || t.startsWith('#') || t.startsWith('*')) type = 'COMMENT'
                else if (/^(const|let|var|function|class|import|export|return|if|else|for|while|switch|case|try|catch|async|await|new|this)\b/.test(t)) type = 'KEYWORD'
                else if (/^['"`]/.test(t) || t.endsWith('"') || t.endsWith("'")) type = 'STR'
                return { content: line + '\n', type }
            })
            sections = [
                { view_model: { primitive: { text: ` *${inputText.substring(0, 50)}*`, __typename: "GenAIMetadataTextPrimitive" }, __typename: "GenAISingleLayoutViewModel" } },
                { view_model: { primitive: { language: "javascript", code_blocks: codeBlocks.slice(0, 100), __typename: "GenAICodeUXPrimitive" }, __typename: "GenAISingleLayoutViewModel" } }
            ]
            break

        default:
            return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏*
*نظـــام غيــر معـــروف*
*⌗╏الأنظمـــة : جينـــاي، ريــش، بتــن، كاروسيـــل، ايريـــش، ادفانســـد، فيديـــو، برودكـــت، سيـــارش، بوســـت، ريــل، تيبـــل، كــود*
*⌗╏*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // إرسال الرسالة
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    const payload = {
        messageContextInfo: {
            threadId: [],
            deviceListMetadata: { senderKeyIndexes: [], recipientKeyIndexes: [] },
            deviceListMetadataVersion: 2,
            botMetadata: { messageDisclaimerText: "", richResponseSourcesMetadata: { sources: [] } }
        },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    submessages: [{ messageType: 2, messageText: inputText }],
                    messageType: 1,
                    unifiedResponse: {
                        data: Buffer.from(JSON.stringify({
                            response_id: `meta-${Date.now()}`,
                            sections
                        })).toString('base64')
                    },
                    contextInfo: {
                        mentionedJid: [m.sender],
                        stanzaId: m.id,
                        participant: m.sender,
                        remoteJid: m.chat,
                        forwardingScore: 1,
                        isForwarded: true,
                        forwardedAiBotMessageInfo: { botJid: "0@bot" },
                        forwardOrigin: 4
                    }
                }
            }
        }
    }

    await conn.relayMessage(m.chat, payload, {})
    await m.react('')
}

handler.command = ['ميتا', 'meta']
export default handler