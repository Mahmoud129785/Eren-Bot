import { isProtected, PROT_MSG } from '../core/protect.js'
//  نظام الإنذارات 
// عند الوصول لـ 3 إنذارات يتم الطرد تلقائي

const toM = (a) => '@' + a.split('@')[0];

async function handler(m, { conn }) {
  let mentioned = m.mentionedJid && m.mentionedJid.length > 0 ? m.mentionedJid : [];

  if (!mentioned || mentioned.length === 0) {
    return m.reply(
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تحـــدد الشخـــص اللـــي هيخـــد تحذيـــر.*\n\n*⌗╏مثـــال*\n*⌗╏.انذار @member*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    );
  }

  let target = mentioned[0];
    if (isProtected(conn, target)) return m.reply(PROT_MSG)

  // تجهيز قاعدة البيانات
  if (!global.db.data.users[target]) global.db.data.users[target] = {};
  if (!global.db.data.users[target].warnings) global.db.data.users[target].warnings = 0;

  // زيادة الإنذارات
  global.db.data.users[target].warnings += 1;

  let warns = global.db.data.users[target].warnings;

  // رسالة الإنذار
  await conn.sendMessage(m.chat, {
    text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏${toM(target)}*
*خــدت تحذيـــر!*
*⌗╏الإنـــذارات الحاليـــة : ${warns}/3*
*التـــزم بالقواعـــد عشـــان تتجنـــب العقـــاب.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    mentions: [target]
  }, { quoted: m });

  // تحقق من الوصول للحد الأقصى (3 إنذارات)
  if (warns >= 3) {
    await conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏${toM(target)} ꭇᥱᥲᥴһᥱժ 𝟑 ᥕᥲꭇᥒ𝗂ᥒ𝗀𐑈*\n*هيتطـــروا مــن الجـــروب دلوقـــت...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
      mentions: [target]
    });

    try {
      await conn.groupParticipantsUpdate(m.chat, [target], 'remove');
      global.db.data.users[target].warnings = 0; // تصفير الإنذارات بعد الطرد
    } catch (e) {
      m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فشــل الطيـــر، اتأكـــد مــن صلاحيـــات البـــوت.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
    }
  }
}

handler.help = ['انذار @المستخدم'];
handler.tags = ['group'];
handler.command = /^انذار$/i;
handler.group = true;
handler.admin = true;

export default handler;