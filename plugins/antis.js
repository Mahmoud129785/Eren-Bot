let handler = async (m, { conn, isBotAdmin }) => {
    if (!m.isGroup) return;
    
    let chat = global.db.data.chats[m.chat] || {};
    
    if (!chat.antiStatus) {
        if (m.text === 'تفعيل_مضاد_الحالات' || m.text === 'antis on') {
            chat.antiStatus = true;
            await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفــعّل*\n\n*⌗╏منــع نشــر الحالـــات*\n*⌗╏أي حالـــة تتنشـــر فــي الجروبـــة هتتمســـح*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
        } else if (m.text === 'تعطيل_مضاد_الحالات' || m.text === 'antis off') {
            chat.antiStatus = false;
            await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مقفـــول*\n\n*⌗╏منــع نشــر الحالـــات*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
        }
        return;
    }
    
    if (!isBotAdmin) return;
    
    let msg = m.message;
    
    let isStatus = false;
    
    if (msg?.protocolMessage?.type === 0) {
        isStatus = true;
    }
    
    if (msg?.senderKeyDistributionMessage) {
        isStatus = true;
    }
    
    if (m.key?.remoteJid === 'status@broadcast') {
        isStatus = true;
    }
    
    if (msg?.extendedTextMessage?.contextInfo?.isForwarded) {
        let remoteJid = msg.extendedTextMessage.contextInfo.remoteJid;
        if (remoteJid === 'status@broadcast') {
            isStatus = true;
        }
    }
    
    if (msg?.imageMessage?.contextInfo?.isForwarded) {
        let remoteJid = msg.imageMessage.contextInfo.remoteJid;
        if (remoteJid === 'status@broadcast') {
            isStatus = true;
        }
    }
    
    if (msg?.videoMessage?.contextInfo?.isForwarded) {
        let remoteJid = msg.videoMessage.contextInfo.remoteJid;
        if (remoteJid === 'status@broadcast') {
            isStatus = true;
        }
    }
    
    if (isStatus) {
        await conn.sendMessage(m.chat, { delete: m.key });
        
        let userName;
        try {
            userName = await conn.getName(m.sender);
        } catch {
            userName = 'مستخدم';
        }
        
        await conn.sendMessage(m.chat, {
            text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏منــع الحالـــات*\n\n*⌗╏اتمسحـــت حالـــة*\n *${userName}*\n*⌗╏مــش مسمـــوح تنشـــر حالـــات فــي الجـــروب*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        }, { quoted: m });
    }
};

handler.command = ['antis'];
handler.help = ['antis on/off'];
handler.tags = ['group'];
handler.admin = true;
handler.botAdmin = true;

export default handler;

export async function before(m, { conn, isBotAdmin }) {
    if (!m.isGroup) return !0;
    if (m.key.fromMe) return !0;
    
    let chat = global.db.data.chats[m.chat] || {};
    
    if (!chat.antiStatus) return !0;
    if (!isBotAdmin) return !0;
    
    let msg = m.message;
    let isStatus = false;
    
    if (msg?.protocolMessage?.type === 0) {
        isStatus = true;
    }
    
    if (msg?.senderKeyDistributionMessage) {
        isStatus = true;
    }
    
    if (msg?.extendedTextMessage?.contextInfo?.isForwarded &&
        msg.extendedTextMessage.contextInfo.remoteJid === 'status@broadcast') {
        isStatus = true;
    }
    
    if (msg?.imageMessage?.contextInfo?.isForwarded &&
        msg.imageMessage.contextInfo.remoteJid === 'status@broadcast') {
        isStatus = true;
    }
    
    if (msg?.videoMessage?.contextInfo?.isForwarded &&
        msg.videoMessage.contextInfo.remoteJid === 'status@broadcast') {
        isStatus = true;
    }
    
    if (isStatus) {
        await conn.sendMessage(m.chat, { delete: m.key });
        
        let userName;
        try {
            userName = await conn.getName(m.sender);
        } catch {
            userName = 'مستخدم';
        }
        
        await conn.sendMessage(m.chat, {
            text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏منــع الحالـــات*\n\n*⌗╏اتمسحـــت حالـــة*\n *${userName}*\n*⌗╏مــش مسمـــوح تنشـــر حالـــات فــي الجـــروب*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        });
        
        return !1;
    }
    
    return !0;
}