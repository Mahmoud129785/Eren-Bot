/**
 *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
 * ║   بلاجن: تصفير رسائل المستخدم       ║
 * ║   الأمر: تصفير | reset-msgs         ║
 * ║   يصفر عداد رسائل المستخدم نفسه      ║
 *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
 */

let handler = async (m, { conn, isAdmin, isOwner, isROwner }) => {
  const chatId  = m.chat;
  const userId  = m.sender;

  // تهيئة الكائن إن لم يكن موجوداً
  if (!global.groupData)                 global.groupData = {};
  if (!global.groupData[chatId])         global.groupData[chatId] = {};
  if (!global.groupData[chatId][userId]) global.groupData[chatId][userId] = {};

  const user = global.groupData[chatId][userId];

  // حفظ الأرقام القديمة للإبلاغ
  const oldTotal = user.messagesSent || 0;
  const oldStats = user.msgStats
    ? { ...user.msgStats }
    : {};

  // التصفير الكامل
  user.messagesSent = 0;
  user.msgStats = {
    video    : 0,
    photo    : 0,
    sticker  : 0,
    audio    : 0,
    document : 0,
    gif      : 0,
    text     : 0
  };

  const reply = `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 تم تصفير السجل*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 المستخدم: @${userId.split('@')[0]}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 الرسائل قبل التصفير: ${oldTotal}*
${oldTotal > 0 ? `*⌗╏ 🪽 فيديوهات: ${oldStats.video    || 0}*
*⌗╏ 🪽 صور: ${oldStats.photo    || 0}*
*⌗╏ 🪽 ملصقات: ${oldStats.sticker  || 0}*
*⌗╏ 🪽 صوتيات: ${oldStats.audio    || 0}*
*⌗╏ 🪽 مستندات: ${oldStats.document || 0}*
*⌗╏ 🪽 GIF: ${oldStats.gif      || 0}*
*⌗╏ 🪽 نصية: ${oldStats.text     || 0}*` : '*⌗╏ 🪽 لم يكن لديك سجل مسبق*'}
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 تم تصفير رسائلك بنجاح!*
*⌗╏ 🪽 يبدأ العد من الصفر الآن*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`;

  await conn.sendMessage(m.chat, {
    text     : reply,
    mentions : [userId]
  });
  await m.react('🪽');
};

handler.command = /^(تصفير|reset-msgs|تصفير_رسايل|صفر)$/i;
handler.group   = true;
handler.fail    = null;
handler.exp     = 0;
handler.help    = ['تصفير'];
handler.tags = ['group', 'section4'];

export default handler;