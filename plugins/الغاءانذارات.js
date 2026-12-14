// ️ إلغاء إنذارات عضو ️

const toM = (a) => '@' + a.split('@')[0];

async function handler(m, { conn }) {
  let target;

  // لو ما فيه منشن أو رد
  if (!(m.mentionedJid && m.mentionedJid.length > 0) && !m.quoted) {
    return m.reply(
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تحـــدد العضـــو اللـــي عايـــز تلغـــي تحذيراتـــه.*\n\n*⌗╏طريقـــة الاستخـــدام*\n*⌗╏.الغاءانذارات @member*\n*⌗╏أو اعمـــل ريبلـــاي علـــى رسالـــة العضـــو واكتبـــ : .الغاءانذارات*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    );
  }

  // تحديد العضو من المنشن أو الرد
  if (m.mentionedJid && m.mentionedJid.length > 0) {
    target = m.mentionedJid[0];
  } else if (m.quoted && m.quoted.sender) {
    target = m.quoted.sender;
  }

  // تجهيز قاعدة البيانات
  if (!global.db.data.users[target]) global.db.data.users[target] = {};
  if (!global.db.data.users[target].warnings) global.db.data.users[target].warnings = 0;

  let before = global.db.data.users[target].warnings; // قبل
  global.db.data.users[target].warnings = 0; // تصفير
  let after = global.db.data.users[target].warnings; // بعد

  // رسالة تعرض "قبل وبعد"
  await conn.sendMessage(m.chat, {
    text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏العضـــو : ${toM(target)}*
*⌗╏الإنـــذارات قبــل : ${before}*
*⌗╏الإنـــذارات بعــد : ${after}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    mentions: [target]
  }, { quoted: m });
}

handler.help = ['الغاءانذارات @المستخدم'];
handler.tags = ['group'];
handler.command = /^الغاءانذارات$/i;
handler.group = true;
handler.admin = true;

export default handler;