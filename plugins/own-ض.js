let handler = async (m, { conn, text, usedPrefix, command }) => {

    if (!m.quoted) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... يرجـــى الـــرد علــى رسالـــة تحتـــوي علــى الكـــود*
*⌗╏مثـــال*
*اعمـــل ريبلـــاي علــى رسالـــة الكـــود واكتـــب*
*⌗╏${usedPrefix + command} 𝗍ᥱ᥉𝗍*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    if (!text) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏اكتـــب اســم الملـــف*

*⌗╏مثـــال*
*⌗╏${usedPrefix + command} 𝗍ᥱ᥉𝗍*

*هيتحفـــظ باســـم*
*⌗╏𝗍ᥱ᥉𝗍.ȷ𐑈*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    const quotedMessage =
        m.quoted.text ||
        m.quoted.caption ||
        ''

    if (!quotedMessage) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... الرسالـــة المحـــددة لــا تحتـــوي علــى نــص*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    await m.react('⏳')

    try {

        const fs = await import('fs')
        const path = await import('path')
        const { fileURLToPath } = await import('url')

        const __filename =
            fileURLToPath(import.meta.url)

        const __dirname =
            path.dirname(__filename)

        const rootDir =
            path.resolve(__dirname, '..')

        let fileName =
            text.endsWith('.js')
            ? text
            : text + '.js'

        const filePath =
            path.join(rootDir, fileName)

        fs.writeFileSync(
            filePath,
            quotedMessage,
            'utf-8'
        )

        await m.react('')

        await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... تــم حفــظ الكـــود بنجـــاح*
*⌗╏الملـــف : ${fileName}*
*⌗╏المســـار : ${filePath}*
*⌗╏الحجـــم : ${(quotedMessage.length / 1024).toFixed(2)}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

    } catch (err) {

        await m.react('')

        console.error(err)

        await m.reply(
            `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏فــي حاجـــة غلــط حصلـــت*\n${err.message}\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        )

    }
}

handler.command = ['savecode', 'حفظ', 'ض']
handler.help = ['savecode']
handler.tags = ['owner','section10']
handler.owner = true
handler.limit = false

export default handler