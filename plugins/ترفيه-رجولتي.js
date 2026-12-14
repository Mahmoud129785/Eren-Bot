let handler = async (m, { conn, command, text }) => {
  let user = m.sender;
  let truly = `طلــب نسبـــة الرجولـــة
*⌗╏(@${user.split('@')[0]})*
نسبـــة رجولتـــك
*⌗╏${mᥲ𝗍һ.floor(Math.random() * 100)}% مــن 100%*
*⌗╏1.4.9*
  `.trim();
  m.reply(truly, null, { mentions: [user] });
};

handler.help = ['tagged'];
handler.tags = ['fun'];
handler.command = /^(رجولتي)$/i;

export default handler;
