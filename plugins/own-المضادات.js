var handler = async (m, { conn, usedPrefix, command, args, isOwner, isAdmin, isROwner }) => {

let isEnable = /true|enable|(turn)?افتح|1/i.test(command)
let chat = global.db.data.chats[m.chat]
let user = global.db.data.users[m.sender]
let bot = global.db.data.settings[conn.user.jid] || {}
let type = (args[0] || '').toLowerCase()
let isAll = false, isUser = false
switch (type) {
case 'ترحيب':
if (!m.isGroup) {
if (!isOwner) {
global.dfail('group', m, conn)
throw false
}
} else if (!isAdmin) {
global.dfail('admin', m, conn)
throw false
}
chat.welcome = isEnable
break
case 'مستوي':
case 'levelup':
isUser = true
user.autolevelup = isEnable
break
case 'simsimi':
case 'سمسمي':
case 'chatbot':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.simi = isEnable
break
case 'كشف':
if (!m.isGroup) {
if (!isOwner) {
global.dfail('group', m, conn)
throw false
}
} else if (!isAdmin) {
global.dfail('admin', m, conn)
throw false
}
chat.detect = isEnable
break
case 'كشف2':
if (!m.isGroup) {
if (!isOwner) {
global.dfail('group', m, conn)
throw false
}} else if (!isAdmin) {
global.dfail('admin', m, conn)
throw false
}
chat.detect2 = isEnable
break
case 'حذف':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.delete = isEnable
break
case 'مضاد':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antibule = !isEnable
break
case 'مضادحذف':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.delete = !isEnable
break
case 'صوراخفاء':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.viewonce = isEnable
break
case 'عام':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['self'] = !isEnable
break
case 'مضادلينكات':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antiLink = isEnable
break
case 'مضادلينكات2':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antiLink2 = isEnable
break
case 'antitraba':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antitraba = isEnable
break
case 'مضادشتايم':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antiToxic = isEnable
break
case 'modohorny':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.modohorny = isEnable
break
case 'استيكرتلقائي':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.autosticker = isEnable
break
case 'اصوات':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.audios = isEnable
break
case 'بايو':
isAll = true
if (!(isOwner)) {
global.dfail('rowner', m, conn)
throw false
}
bot.autoBio = isEnable
break
case 'تقيد':
isAll = true
if (!isOwner) {
global.dfail('owner', m, conn)
throw false
}
bot.restrict = isEnable
break
case 'البوت_الفرعي':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
bot.modejadibot = isEnable
break     
case 'nyimak':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['nyimak'] = isEnable
break
case 'الصحين':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['autoread'] = isEnable
break
case 'sololatinos':
case 'sololatino':
case 'onlylatinos':
case 'onlylat':
case 'antiarabe':
case 'مضادالفيك':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.onlyLatinos = isEnable
break
case 'ادمن_فقط':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.modoadmin = isEnable
break
case 'antistickers':
case 'مضاداستيكر':
case 'antipegatina':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
throw false
}}
chat.antiSticker = isEnable
break
case 'برايفت':
case 'برايفتت':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['pconly'] = isEnable
break
case 'جروبات':
case 'جروباتت':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['gconly'] = isEnable
break
case 'nsfw':
case '+18':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.nsfw = isEnable
break
case 'مضادبرايفت':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
bot.antiPrivate = isEnable
break
case 'swonly':
case 'statusonly':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['swonly'] = isEnable
break
case 'مضادالمكالمات':
case 'مكالمات':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
global.opts['antiCall'] = isEnable
bot.antiCall = isEnable
break
case 'ميتا':
case 'رسائلميتا':
isAll = true
if (!isROwner) {
global.dfail('rowner', m, conn)
throw false
}
bot.metaMessages = isEnable
break
case 'مضادبوت':
case 'مضادبوتات':
case 'antibot':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antibot = isEnable
break
case 'مضادمنشن':
case 'مضادتاج':
case 'antitag':
if (m.isGroup) {
if (!(isAdmin || isOwner)) {
global.dfail('admin', m, conn)
throw false
}}
chat.antitag = isEnable
break
default:
if (!/[01]/.test(command)) return await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏إعـــدادات الجـــروب*

*⌗╏${usedPrefix + command} ترحيـــب*
*⌗╏${usedPrefix + command} مضادلينكـــات*
*⌗╏${usedPrefix + command} مضادلينكـــات2*
*⌗╏${usedPrefix + command} مضادالفيـــك*
*⌗╏${usedPrefix + command} صوراخفـــاء*
*⌗╏${usedPrefix + command} مضادشتايـــم*
*⌗╏${usedPrefix + command} مستـــوي*
*⌗╏${usedPrefix + command} +18*
*⌗╏${usedPrefix + command} سمسمـــي*
*⌗╏${usedPrefix + command} كشــف*
*⌗╏${usedPrefix + command} مضـــاد*
*⌗╏${usedPrefix + command} ادمـــن_فقــط*
*⌗╏${usedPrefix + command} مضاداستيكـــر*
*⌗╏${usedPrefix + command} استيكرتلقائـــي*
*⌗╏${usedPrefix + command} مضادحـــذف*


*⌗╏${usedPrefix + command} تقييـــد*
*⌗╏${usedPrefix + command} عــام*
*⌗╏${usedPrefix + command} برايفـــت*
*⌗╏${usedPrefix + command} جروبـــات*
*⌗╏${usedPrefix + command} الصحيـــن*
*⌗╏${usedPrefix + command} مضادبرايفـــت*
*⌗╏${usedPrefix + command} مضادالمكالمـــات*
*⌗╏${usedPrefix + command} مضادبـــوت*
*⌗╏${usedPrefix + command} ميتـــا*
*⌗╏${usedPrefix + command} مضادمنشـــن*
*⌗╏${usedPrefix + command} البـــوت_الفرعـــي*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m )
throw false
}
conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏${isEnable ? '' : ''} 𝗍һᥱ ᥆ρ𝗍𝗂᥆ᥒ ${type} 𝗂𐑈 ${isEnable ? 'مفعّل' : 'مقفول'} 𝖿᥆ꭇ ${isAll ? 'البوت ده' : isUser ? '' : 'الشات ده.'}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m )

}
handler.help = ['en', 'dis'].map(v => v + 'able')
handler.tags = ['nable', 'owner','section10']
handler.owner = true
handler.command = /^((en|dis)able|ا(فتح|قفل)|(turn)?[01])$/i

export default handler