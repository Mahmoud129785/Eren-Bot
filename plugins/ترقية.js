//  ترقية عضو لمشرف 

const toM = (a) => '@' + a.split('@')[0];

async function handler(m, { conn }) {
  let target;

  // لو ما فيه منشن أو رد
  if (!(m.mentionedJid && m.mentionedJid.length > 0) && !m.quoted) {
    return m.reply(
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تحـــدد العضـــو اللـــي عايـــز تــرفّعــه أدمـــن.*\n\n*⌗╏طريقـــة الاستخـــدام*\n*⌗╏.ترقية @member*\n*⌗╏أو اعمـــل ريبلـــاي علـــى رسالـــة العضـــو واكتبـــ : .ترقية*\n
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

  try {
    await conn.groupParticipantsUpdate(m.chat, [target], 'promote');
    await conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏${toM(target)} اتـــرقّــى لأدمـــن بنجـــاح!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
      mentions: [target]
    }, { quoted: m });
  } catch (e) {
    m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فشــل ترفيـــع العضـــو، اتأكـــد مــن صلاحيـــات البـــوت (لـــازم يكـــون أدمـــن).*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
  }
}

handler.help = ['ترقية @المستخدم'];
handler.tags = ['group'];
handler.command = /^ترقية$/i;
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;