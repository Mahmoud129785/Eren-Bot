import { isProtected, PROT_MSG } from '../core/protect.js'
let handler = async (m, { conn, participants, usedPrefix, command }) => {

    let kickte = `*⌗╏اعمـــل منشـــن للشخـــص، يـــا بطـــل!*`
    let ownerJids = ['201151094460@s.whatsapp.net', '@s.whatsapp.net'] // أرقام المطورين
    let botNumber = '201151773932@s.whatsapp.net' // رقم البوت اللي ممنوع طرده

    if (!m.mentionedJid[0] && !m.quoted) return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${kickte}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m.chat, { mentions: conn.parseMention(kickte)}) 
    let user = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted.sender
    if (isProtected(conn, user)) return m.reply(PROT_MSG)

    if (user === botNumber) {
        return await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏أنا بطـــرد نفســـي! إزاي ده يحصـــل أصلًا؟!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    if (ownerJids.includes(user)) {
        return await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏عايـــز تطـــرد المطـــور بتاعـــي! مستحيـــل طبعـــاً*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    await conn.groupParticipantsUpdate(m.chat, [user], 'remove')
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏مــع السلامـــة يــا بطــل، اتطـــردت بأمـــر مــن @${m.sender.split('@')[0]}!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, { mentions: [m.sender] }) 
}

handler.help = ['kick @user']
handler.tags = ['group']
handler.command = ['kick', 'طرد', 'كسمو', 'بره', 'خرجو', 'طلعو', 'غورو', 'مشيه'] 
handler.admin = true
handler.group = true
handler.botAdmin = true

export default handler
