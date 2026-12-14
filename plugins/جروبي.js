let handler = async (m, { conn, participants, groupMetadata }) => {
const pp = await conn.profilePictureUrl(m.chat, 'image').catch(_ => null) || './avatar_contact.png'
const { antiToxic, antiTraba, antiviewonce, isBanned, welcome, detect, sWelcome, sBye, sPromote, sDemote, antiLink, antiLink2, temporal, reaction, antiTelegram, antiFacebook, antiTiktok, antiYoutube, modohorny, antiTwitter, antiInstagram, stickers, autolevelup, autosticker, antitoxic, antibadword, antifake, modoadmin, audios, delete: del } = global.db.data.chats[m.chat]
const groupAdmins = participants.filter(p => p.admin)
const listAdmin = groupAdmins.map((v, i) => ` ${i + 1}. @${v.id.split('@')[0]}`).join('\n')
const owner = groupMetadata.owner || groupAdmins.find(p => p.admin === 'superadmin')?.id || m.chat.split`-`[0] + '@s.whatsapp.net'

let text = `
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏معلومـــات الجروبـــة*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏رقــم الجـــروب : ${groupMetadata.id}*
*⌗╏اســم الجـــروب : ${groupMetadata.subject}*
*⌗╏الأعضـــاء : ${participants.length}*
*⌗╏صاحـــب الجـــروب : @${owner.split('@')[0]}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ᥲժm𝗂ᥒ𐑈*
${listAdmin}  
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*إعـــدادات الجـــروب*
*⌗╏ᥕᥱᥣᥴ᥆mᥱ : ${welcome ? '' : ''}*
*⌗╏ժᥱ𝗍ᥱᥴ𝗍᥆ꭇ : ${detect ? '' : ''}*
*⌗╏رفــع المستـــوى تلقائـــي : ${global.db.data.users[m.sender].autolevelup ? '' : ''}*
*⌗╏تحكـــم الطـــرد والإضافـــة : ${global.db.data.settings[conn.user.jid].restrict ? '' : ''}*
*⌗╏منــع الســـب : ${antibadword ? '' : ''}*
*⌗╏منــع اللينكـــات : ${antiLink ? '' : ''}*
*⌗╏ستيكـــرات تلقائيـــة : ${autosticker ? '' : ''}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*إعـــدادات الرسايـــل*
*⌗╏رسالـــة الترحيـــب : ${sWelcome}*
*⌗╏رسالـــة الـــوداع : ${sBye}*
*⌗╏رسالـــة الترقيـــة : ${sPromote}*
*⌗╏رسالـــة التنزيـــل : ${sDemote}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*وصــف الجـــروب*
 ${groupMetadata.desc?.toString() || 'مش متاح'}  

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
`.trim()

conn.sendFile(m.chat, pp, 'group.jpg', text, m, false, { mentions: [...groupAdmins.map(v => v.id), owner] })
}

handler.help = ['infogp']
handler.tags = ['group']
handler.command = ['قروبي', 'infogroup', 'infogp', 'جروبي'] 
handler.group = true
handler.admin = true

export default handler