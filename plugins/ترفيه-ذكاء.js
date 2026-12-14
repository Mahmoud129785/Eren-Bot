let handler = async (m, { conn, command, text }) => {
let intelligence = `نسبـــة الذكـــاء
*⌗╏نســـبة الذكـــاء لـ ${text} هـــي ${mᥲ𝗍һ.𝖿ᥣ᥆᥆ꭇ(mᥲ𝗍һ.ꭇᥲᥒժ᥆m()* 100)}% مــن 100%*
ألــف سلامـــة
`.trim()
m.reply(intelligence, null, { mentions: conn.parseMention(intelligence) })}
handler.help = ['intelligence']
handler.tags = ['fun']
handler.command = /^(ذكاء)$/i
export default handler