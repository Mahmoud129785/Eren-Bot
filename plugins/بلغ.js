import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
// أمر إرسال بلاغات على قناة واتساب

let handler = async (m, { conn, text, command, usedPrefix }) => {
    const isOwner = global.owner.map(v => v + '@s.whatsapp.net').includes(m.sender);
    if (!isOwner) return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الأمـــر ده للمطـــور بــس.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);

    if (!text) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*ابعـــت التقاريـــر علــى قنـــاة*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏طريقـــة الاستخـــدام*
*⌗╏${usedPrefix + command} <لينـــك القنـــاة> | <العـــدد> | <نــص البلـــاغ>*

*⌗╏مثـــال*
*⌗╏${usedPrefix + command} https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C | 5 | نــص الرسالـــة*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    let parts = text.split('|');
    let channelUrl = parts[0]?.trim();
    let jumlah = parseInt(parts[1]?.trim() || '1');
    let pesan = parts[2]?.trim() || ' ';

    if (!channelUrl.includes('whatsapp.com/channel/')) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏لينـــك غلــط!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    if (isNaN(jumlah) || jumlah < 1) return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*العـــدد غلــط!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    if (jumlah > 30) return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏mᥲx 𝟑𝟎 ꭇᥱρ᥆ꭇ𝗍𐑈.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);

    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ببعـــت ${jumlah} بلـــاغ للقنـــاة...*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);

    let success = 0;
    for (let i = 1; i <= jumlah; i++) {
        try {
            const msg = generateWAMessageFromContent(channelUrl, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: pesan },
                            footer: { text: ` بلـــاغ ${i}/${jumlah} •> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*` },
                            contextInfo: { isForwarded: true }
                        }
                    }
                }
            }, { userJid: conn.user.jid });
            await conn.relayMessage(channelUrl, msg.message, {});
            success++;
            await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (err) {
            console.error(err);
        }
    }

    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اتبعـــت ${success}/${jumlah} بلـــاغ للقنـــاة*\n${channelUrl}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    await m.react('');
};

handler.command = /^(قناة-بلغ|channel-report)$/i;
handler.owner = true;

export default handler;