let handler = async (m, { conn, text, usedPrefix, command }) => {
    let chats = Object.values(conn.chats || {}).filter(chat => String(chat && chat.id || '').endsWith('@g.us'))

    if (chats.length === 0) return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*البـــوت مــش فــي أي جـــروب دلوقـــت.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')

    if (!text) {
        let txt = `*قايمــة الجروبهــات*\n\n`
        chats.forEach((chat, index) => {
            txt += `*⌗╏${index + 1}. ${chat.subject || 'مفيــش اســم'}*\n`
            txt += `*⌗╏ID : ${chat.id}*\n\n`
        })
        txt += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        txt += `طريقة الاستخدام\n`
        txt += `*⌗╏${usedPrefix + command} [رقــم الجـــروب] [عــدد الأرقـــام]*\n\n`
        txt += `*⌗╏مثــال*\n`
        txt += `*⌗╏${usedPrefix + command} 1 15*`
        return m.reply(txt)
    }

    let args = text.split(' ')
    let groupIndex = parseInt(args[0]) - 1
    let count = parseInt(args[1]) || 10

    if (isNaN(groupIndex) || groupIndex < 0 || groupIndex >= chats.length) {
        return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*رقــم الجـــروب غلــط.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
    }

    let targetGroup = chats[groupIndex]
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الجـــروب بيتـــم حظـــره : ${targetGroup.subject || targetGroup.id}...*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

    function generateRandomNumber() {
        let num = '20'
        for (let i = 0; i < 10; i++) {
            num += Math.floor(Math.random() * 10)
        }
        return num + '@s.whatsapp.net'
    }

    for (let i = 0; i < count; i++) {
        let jid = generateRandomNumber()
        try {
            await conn.groupParticipantsUpdate(targetGroup.id, [jid], 'add')
            await new Promise(resolve => setTimeout(resolve, 1500))
        } catch (e) {
            console.error(`فشل إضافة الرقم ${jid}:`, e)
        }
    }

    await m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*العمليـــة خلصـــت بنجـــاح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
}

handler.help = ['بند <رقم> <عدد>']
handler.tags = ['owner','section10']
handler.owner = true
handler.command = ['بند', 'تبنيد', 'دز']
handler.limit = 2

export default handler