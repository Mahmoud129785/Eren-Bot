let handler = async (m, { conn, command, text }) => {
let stupidity = `نسبـــة الغبـــاء
*⌗╏نســـبة الغبـــاء لـ ${text} هـــي ${mᥲ𝗍һ.𝖿ᥣ᥆᥆ꭇ(mᥲ𝗍һ.ꭇᥲᥒժ᥆m()* 100)}% مــن 100%*
ألــف سلامـــة
`.trim()
m.reply(stupidity, null, { mentions: conn.parseMention(stupidity) })}
handler.help = ['stupidity']
handler.tags = ['fun']
handler.command = /^(غباء)$/i
export default handler