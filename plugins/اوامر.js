import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { tr } from '../core/i18n.js';
import { channelLine } from '../core/channel.js'

function clockString(ms) {
    let h = Math.floor(ms / 3600000);
    let m = Math.floor((ms % 3600000) / 60000);
    let s = Math.floor((ms % 60000) / 1000);
    return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
}

const menuBody = (m, v) => { const { level, rtotalreg, role, exp, time, week } = v; return tr(m.sender, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ معلوماتـــك*
*⌗╏المستـــوى*
*⌗╏المسجليـــن : ${rtotalreg}*
*⌗╏الرتبـــة : ${role || ''}*
*⌗╏الخبـــرة : ${exp || 0} XP*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏معلومـــات البـــوت*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏المطـــور : ȷ᥆һᥲᥒ*
*⌗╏المنصـــة : ᥱꭇꭇ᥆ꭇ𝟒𝟎𝟒*
*⌗╏التاريـــخ : ${time}*
*⌗╏اليـــوم : ${week}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
${channelLine()}
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏معلوماتـــك*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏المستـــوى*
*⌗╏المسجليـــن : ${rtotalreg}*
*⌗╏الرتبـــة : ${role || ''}*
*⌗╏الخبـــرة : ${exp || 0} XP*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏معلومـــات البـــوت*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏المطـــور : ȷ᥆һᥲᥒ*
*⌗╏المنصـــة : ᥱꭇꭇ᥆ꭇ𝟒𝟎𝟒*
*⌗╏التاريـــخ : ${time}*
*⌗╏اليـــوم : ${week}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
${channelLine()}
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`) }

const handler = async (m, { conn }) => {
    try {
        let uptime = clockString(process.uptime() * 1000);
        let user = global.db.data.users[m.sender] || {};
        let { role, level, exp } = user;
        let rtotalreg = Object.keys(global.db.data.users).length;
        let now = new Date();
        let week = now.toLocaleDateString('ar-TN', { weekday: 'long' });
        let time = now.toLocaleDateString('ar-TN', { year: 'numeric', month: 'long', day: 'numeric' });

        await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });

        // header image: the catbox image already used by his menus; header without image if preparing it fails
        let media = null
        try {
            media = await global.prepLocalImage(conn, 3)
        } catch (e) { console.error('[menu] image failed:', e?.message) }

        let message = {    
            viewOnceMessage: {    
                message: {    
                    interactiveMessage: {    
                        body: {     
                            text: menuBody(m, { level, rtotalreg, role, exp, time, week }),subtitle: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*"
                        },
                        header: media ? { title: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", subtitle: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", hasMediaAttachment: true, ...media } : { title: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*", hasMediaAttachment: false },
                        contextInfo: { mentionedJid: [m.sender], isForwarded: false },
                        nativeFlowMessage: {
                            buttons: [
                                {
                                    name: 'single_select',
                                    buttonParamsJson: JSON.stringify({
                                        title: '⌗╏الأوامــر',
                                        sections: [
                                            { title: '⌗╏قســم الألعاب', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 1', title: '⌗╏قســم الألعاب', description: '.ق1', id: '.ق1' }] },
                                            { title: '⌗╏قســم المشرفين', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 2', title: '⌗╏قســم المشرفين', description: '.ق2', id: '.ق2' }] },
                                            { title: '⌗╏قســم الأدوات', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 3', title: '⌗╏قســم الأدوات', description: '.ق3', id: '.ق3' }] },
                                            { title: '⌗╏قســم التحميل', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 4', title: '⌗╏قســم التحميل', description: '.ق4', id: '.ق4' }] },
                                            { title: '⌗╏قســم التحويل', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 5', title: '⌗╏قســم التحويل', description: '.ق5', id: '.ق5' }] },
                                            { title: '⌗╏قســم الذكاء الاصطناعي', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 6', title: '⌗╏قســم الذكاء الاصطناعي', description: '.ق6', id: '.ق6' }] },
                                            { title: '⌗╏قســم الترفيه', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 7', title: '⌗╏قســم الترفيه', description: '.ق7', id: '.ق7' }] },
                                            { title: '⌗╏قســم الديني', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 8', title: '⌗╏قســم الديني', description: '.ق8', id: '.ق8' }] },
                                            { title: '⌗╏قســم الصور', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 9', title: '⌗╏قســم الصور', description: '.ق9', id: '.ق9' }] },
                                            { title: '⌗╏قســم الذكاء الصوتي', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 10', title: '⌗╏قســم الذكاء الصوتي', description: '.ق10', id: '.ق10' }] },
                                            { title: '⌗╏قســم مشاهدة الأنمي والأفلام', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 11', title: '⌗╏قســم مشاهدة الأنمي والأفلام', description: '.ق11', id: '.ق11' }] },
                                            { title: '⌗╏قســم توليد الصور والفيديو', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 12', title: '⌗╏قســم توليد الصور والفيديو', description: '.ق12', id: '.ق12' }] },
                                            { title: '⌗╏قســم المطور', rows: [{ header: '⌗╏᥉ᥱᥴ𝗍𝗂᥆ᥒ 13', title: '⌗╏قســم المطور', description: '.ق13', id: '.ق13' }] },

                                        ]
                                    })
                                },
                                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⋄┄〘 المطــور ‍ 〙┄⋄', id: '.ق13' }) },
                                { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⋄┄〘 البنــج  〙┄⋄', id: '.بنج' }) },
                                ...(global.channel ? [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '⋄┄〘 قنــاة الدعــم  〙┄⋄', url: global.channel, merchant_url: global.channel }) }] : []),
                                ...(global.group ? [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '⋄┄〘 جــروب الدعــم  〙┄⋄', url: global.group, merchant_url: global.group }) }] : [])
                            ],
                            messageParamsJson: JSON.stringify({
                                limited_time_offer: { text: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*', url: global.channel || '', copy_code: '.اوامر', expiration_time: Date.now() + 86400000 },
                                bottom_sheet: { in_thread_buttons_limit: 1, divider_indices: [1, 2, 3], list_title: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*', button_title: '⌗╏الأوامــر' },
                                tap_target_configuration: { title: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*', description: 'ȷ᥆һᥲᥒ', canonical_url: global.channel || '', domain: 'whatsapp.com', button_index: 0 }
                            })
                        }
                    }
                }
            }
        };

        if (tr(m.sender, 'en', 'ar') === 'ar') {
            try {
                const nf = message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage
                const b = nf.buttons[0]
                const j = JSON.parse(b.buttonParamsJson)
                j.title = '⌗╏الأوامــر'
                const pick = (t) => { const i = String(t).indexOf(' - '); return i > -1 ? '⌗╏' + String(t).slice(i + 3) : t }
                for (const sec of j.sections) { sec.title = pick(sec.title); for (const r of sec.rows || []) { if (r.title) r.title = pick(r.title) } }
                b.buttonParamsJson = JSON.stringify(j)
            } catch (e) { console.error('[menu] ar titles failed:', e?.message) }
        }

        // same message type (native flow, single_select + quick_reply + cta_url); falls back to the previous simple menu if WhatsApp rejects it
        const plainMenu = async () => {
            const simple = JSON.parse(JSON.stringify(message))
            delete simple.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.messageParamsJson
            const sm = generateWAMessageFromContent(m.chat, simple, { userJid: conn.user.jid, quoted: m })
            await conn.relayMessage(m.chat, sm.message, { messageId: sm.key.id })
        }
        const msg = generateWAMessageFromContent(m.chat, message, { userJid: conn.user.jid, quoted: m })
        await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
        if (!global.__richPending) global.__richPending = new Map()
        global.__richPending.set(msg.key.id, { fn: plainMenu })
        setTimeout(() => global.__richPending.delete(msg.key.id), 60000)
    } catch (err) {
        console.error(err);
        await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ حصــل خطــأ وأحنـــا بنشغـــل الأمـــر*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
${channelLine()}
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
    }
};

handler.help = ['menu'];
handler.tags = ['main'];
handler.command = ['اوامر', 'القائمة'];

export default handler;