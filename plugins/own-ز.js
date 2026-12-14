let handler = async (m, { text, usedPrefix, command }) => {

    if (!text) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏اكتـــب اســم الملـــف*

*⌗╏مثـــال*
*⌗╏${usedPrefix + command} 𝗍ᥱ᥉𝗍.ȷ𐑈*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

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

        if (!fs.existsSync(filePath)) {
            return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*الملـــف مــش موجـــود*

 ${fileName}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
        }

        fs.unlinkSync(filePath)

        await m.react('🪽')

        await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*الملـــف اتمســـح بنجـــاح*

 ${fileName}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

    } catch (err) {

        console.error(err)

        await m.reply(
            `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏فــي حاجـــة غلــط حصلـــت*\n${err.message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        )

    }
}

handler.command = ['ز', 'حذف_ملف', 'delfile']
handler.help = ['deletefile']
handler.tags = ['owner','section10']
handler.owner = true
handler.limit = false

export default handler