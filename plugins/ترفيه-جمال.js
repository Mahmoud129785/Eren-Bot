let handler = async (m, { conn, command, text }) => {
let beauty = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*نسبـــة الجمـــال*
*⌗╏نسبـــة الجمـــال لـ ${text}*
*⌗╏${mᥲ𝗍һ.floor(Math.random() * 100)}% مــن 100%*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
`.trim()
m.reply(beauty, null, { mentions: conn.parseMention(beauty) })}
handler.help = ['beauty']
handler.tags = ['fun']
handler.command = /^(جمال)$/i
export default handler