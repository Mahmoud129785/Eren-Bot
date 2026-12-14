import { prepareWAMessageMedia } from '@whiskeysockets/baileys';


const handler = async (m, { conn, usedPrefix }) => {
    let user = global.db.data.users[m.sender];
    let name = conn.getName(m.sender);
    let { bank, exp, health } = user;
    
    let wealth = ' *مفلس* ';
    if (bank > 3000) wealth = ' *فقير *';
    if (bank > 6000) wealth = ' موظــف حكومــي';
    if (bank > 100000) wealth = ' *ᑲᥙ᥉𝗂ᥒᥱ᥉᥉mᥲᥒ*';
    if (bank > 1000000) wealth = ' *غني*';
    if (bank > 10000000) wealth = ' *مليونير*';
    if (bank > 1000000000) wealth = ' *ملياردير*';

    let response = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ᑲᥲᥒƙ*
*⌗╏الاســـم : ${name}*
*⌗╏ᑲᥲᥣᥲᥒᥴᥱ : ${bank} ժ᥆ᥣᥣᥲꭇ𐑈*
*⌗╏ᥕᥱᥲᥣ𝗍һ : ${wealth}*
*⌗╏الصحـــة : ${health}*
*⌗╏xρ : ${exp} xρ*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*نصايـــح فلوسيـــة*
*⌗╏اكـــتب .ايداع عشـــان تحـــط فلـــوس فـــي البنـــك!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

    const imageUrl = KIMG(2) 

    await conn.relayMessage(m.chat, {
        viewOnceMessage: {
            message: {
                interactiveMessage: {
                    header: { title: ` مــيــكــو ` },
                    body: { text: response, subtitle: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*" },
                    header: {
                        hasMediaAttachment: true,
                        ...(await prepareWAMessageMedia({ image: { url: imageUrl } }, { upload: conn.waUploadToServer }, { quoted: m }))
                    },
                    nativeFlowMessage: {
                        buttons: [
                            {
                                name: "quick_reply",
                                buttonParamsJson: `{\"display_text\":\" الـبـنـك\",\"id\":\"${usedPrefix}بنك\"}`
                            },
                            {
                                name: "quick_reply",
                                buttonParamsJson: `{\"display_text\":\" المستـــوى\",\"id\":\"${usedPrefix}لفــل\"}`
                            },
                            {
                                name: "quick_reply",
                                buttonParamsJson: `{\"display_text\":\" محفظتـــي\",\"id\":\"${usedPrefix}محفظـــة\"}`
                            }
                        ]
                    },
                    messageParamsJson: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'
                }
            }
        }
    }, {});
}

handler.help = ['البنك'];
handler.tags = ['economy'];
handler.command = ['البنك', 'بنك'];

export default handler;