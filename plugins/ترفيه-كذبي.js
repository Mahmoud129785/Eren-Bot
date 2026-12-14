let handler = async (m, { conn, command, text }) => {
let user = m.sender;
  let Lie = `طلــب نسبـــة الكـــذب
*⌗╏(@${user.split('@')[0]})*
*⌗╏نســـبة الكـــذب بتاعتـــك ${mᥲ𝗍һ.𝖿ᥣ᥆᥆ꭇ(mᥲ𝗍һ.ꭇᥲᥒժ᥆m()* 100)}% مــن 100%*
*⌗╏1.4.9*
`.trim()
m.reply(Lie, null, { mentions: conn.parseMention(Lie) })}
handler.help = ['Lie']
handler.tags = ['fun']
handler.command = /^(كذبتي|كذبي)$/i
export default handler
