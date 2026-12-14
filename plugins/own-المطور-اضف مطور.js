let handler = async (m, { conn, text }) => {
    let who
    if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : text
    else who = m.chat
    if (!who) throw 'اعمــل منشــن للشخــص اللي عــايز تضيفــه لقايمــة مطــوري البوت (owner)'
    if (global.owner.includes(who.split('@')[0])) throw 'لقد أصبح هذا الشخص هو المالك!'
    global.owner.push([who.split('@')[0], m.name, true])
    const caption = `*⌗╏دلوقتي @${who.split('@')[0]} بقى من مطوري البوت*`
    await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${caption}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m, {
        mentions: conn.parseMention(caption)
    });
}
handler.help = ['addowner']
handler.tags = ['owner','section10']
handler.command = /^اضف-مطور$/i
handler.owner = true

export default handler
