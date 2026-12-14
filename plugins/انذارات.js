//  عرض إنذارات عضو 

const toM = (a) => '@' + a.split('@')[0];

async function handler(m, { conn, args }) {
  let target;

  // تحديد العضو (منشن > رد > رقم > المرسل نفسه)
  if (m.mentionedJid && m.mentionedJid.length > 0) {
    target = m.mentionedJid[0];
  } else if (m.quoted && m.quoted.sender) {
    target = m.quoted.sender;
  } else if (args[0]) {
    let num = args[0].replace(/\D/g, '');
    if (!num) return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اكتـــب رقــم صــح أو اعمـــل منشـــن لعضـــو.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
    target = num + '@s.whatsapp.net';
  } else {
    target = m.sender;
  }

  // تجهيز قاعدة البيانات
  if (!global.db.data.users[target]) global.db.data.users[target] = {};
  if (!global.db.data.users[target].warnings) global.db.data.users[target].warnings = 0;

  let warns = global.db.data.users[target].warnings;

  // إرسال رسالة الإنذارات
  await conn.sendMessage(m.chat, {
    text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏العضـــو : ${toM(target)}*
*⌗╏ᥕᥲꭇᥒ𝗂ᥒ𝗀𐑈 : ${warns}/𝟑*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    mentions: [target]
  }, { quoted: m });
}

handler.help = ['انذارات @المستخدم'];
handler.tags = ['group'];
handler.command = /^انذارات$/i;
handler.group = true;

export default handler;