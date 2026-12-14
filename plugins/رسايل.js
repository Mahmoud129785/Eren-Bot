/**
 *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
 * ║   بلاجن: إحصائيات رسائل المستخدم      ║
 * ║   الأمر: رسايل | رسايلي | msg-stats   ║
 * ║   يحسب: فيديو، صور، ملصقات، صوت،      ║
 * ║          مستندات، GIF، نصية            ║
 *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
 */

// ─── دالة مساعدة لتهيئة بيانات المستخدم *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
function initUser(chatId, userId) {
  if (!global.groupData) global.groupData = {};
  if (!global.groupData[chatId]) global.groupData[chatId] = {};
  if (!global.groupData[chatId][userId]) {
    global.groupData[chatId][userId] = {
      messagesSent: 0,
      msgStats: { video: 0, photo: 0, sticker: 0, audio: 0, document: 0, gif: 0, text: 0 }
    };
  }
  const user = global.groupData[chatId][userId];
  if (!user.msgStats) {
    user.msgStats = { video: 0, photo: 0, sticker: 0, audio: 0, document: 0, gif: 0, text: 0 };
  }
  // ضمان وجود جميع الحقول
  const fields = ['video', 'photo', 'sticker', 'audio', 'document', 'gif', 'text'];
  for (const f of fields) {
    if (typeof user.msgStats[f] !== 'number') user.msgStats[f] = 0;
  }
  if (typeof user.messagesSent !== 'number') user.messagesSent = 0;
  return user;
}

// ─── البلاجن الرئيسي *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
let handler = async (m, { conn, args, participants, usedPrefix, command }) => {
  const chatId = m.chat;

  // تحديد المستخدم المستهدف (منشن أو رد أو النفس)
  let target =
    (m.mentionedJid && m.mentionedJid[0]) ||
    (m.quoted && m.quoted.sender) ||
    m.sender;

  // تهيئة البيانات إن لم تكن موجودة
  const userData = initUser(chatId, target);
  const stats = userData.msgStats;

  const videos    = stats.video    || 0;
  const photos    = stats.photo    || 0;
  const stickers  = stats.sticker  || 0;
  const audio     = stats.audio    || 0;
  const documents = stats.document || 0;
  const gifs      = stats.gif      || 0;
  const texts     = stats.text     || 0;

  // الإجمالي من الإحصائيات التفصيلية
  const total = videos + photos + stickers + audio + documents + gifs + texts;
  // الإجمالي الكلي من العداد الرئيسي (يشمل أي أنواع أخرى)
  const totalAll = userData.messagesSent || total;

  // اسم المستخدم
  let name;
  try { name = conn.getName(target) || target.split('@')[0]; }
  catch { name = target.split('@')[0]; }

  // بناء شريط تقدم بسيط
  const bar = (count, total) => {
    if (total === 0) return '░░░░░░░░░░';
    const fill = Math.round((count / total) * 10);
    return '█'.repeat(fill) + '░'.repeat(10 - fill);
  };

  const pct = (n) => total > 0 ? `${((n / total) * 100).toFixed(1)}%` : '0%';

  const msg = `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 إحصائيات رسائل المستخدم*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 المستخدم: @${target.split('@')[0]}*
*⌗╏ 🪽 إجمالي الرسائل: ${totalAll}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 فيديوهات*
\`${bar(videos, total)}\` *${videos}* _(${pct(videos)})_

*⌗╏ 🪽 صور*
\`${bar(photos, total)}\` *${photos}* _(${pct(photos)})_

*⌗╏ 🪽 ملصقات*
\`${bar(stickers, total)}\` *${stickers}* _(${pct(stickers)})_

*⌗╏ 🪽 صوتيات*
\`${bar(audio, total)}\` *${audio}* _(${pct(audio)})_

*⌗╏ 🪽 مستندات*
\`${bar(documents, total)}\` *${documents}* _(${pct(documents)})_

*⌗╏ 🪽 GIF*
\`${bar(gifs, total)}\` *${gifs}* _(${pct(gifs)})_

*⌗╏ 🪽 رسائل نصية*
\`${bar(texts, total)}\` *${texts}* _(${pct(texts)})_
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`;

  await conn.sendMessage(m.chat, {
    text: msg,
    mentions: [target]
  });
  await m.react('🪽');
};

// ─── دالة التتبع التلقائي (تعمل على كل رسالة قبل معالجتها) *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
handler.before = async function (m) {
  try {
    // تجاهل الرسائل الفارغة أو من البوت نفسه
    if (!m || !m.sender || !m.chat || !m.message) return false;
    if (m.fromMe) return false;

    const chatId = m.chat;
    const userId = m.sender;
    const mtype  = m.mtype;

    // تجاهل أنواع النظام
    const systemTypes = [
      'protocolMessage',
      'senderKeyDistributionMessage',
      'messageContextInfo',
      'reactionMessage',
      'pollUpdateMessage',
      'pollCreationMessage',
      'viewOnceMessage',
      'ephemeralMessage'
    ];
    if (!mtype || systemTypes.includes(mtype)) return false;

    const user = initUser(chatId, userId);

    // تصنيف نوع الرسالة
    if (mtype === 'videoMessage') {
      // GIF = فيديو مع gifPlayback
      if (m.msg && m.msg.gifPlayback === true) {
        user.msgStats.gif += 1;
      } else {
        user.msgStats.video += 1;
      }
    } else if (mtype === 'imageMessage') {
      // التحقق من GIF عبر الميميتايب أيضاً
      const mime = m.msg && (m.msg.mimetype || '');
      if (mime.includes('gif')) {
        user.msgStats.gif += 1;
      } else {
        user.msgStats.photo += 1;
      }
    } else if (mtype === 'stickerMessage') {
      user.msgStats.sticker += 1;
    } else if (mtype === 'audioMessage') {
      user.msgStats.audio += 1;
    } else if (
      mtype === 'documentMessage' ||
      mtype === 'documentWithCaptionMessage'
    ) {
      user.msgStats.document += 1;
    } else if (
      mtype === 'conversation' ||
      mtype === 'extendedTextMessage'
    ) {
      user.msgStats.text += 1;
    }
    // باقي الأنواع (موقع، جهة اتصال...) تُحتسب فقط في الإجمالي

    // تحديث العداد الكلي
    user.messagesSent += 1;

  } catch (e) {
    // لا نوقف البوت بسبب خطأ في التتبع
    console.error('[رسايل-مفصلة] خطأ في before:', e?.message || e);
  }

  return false; // السماح لبقية البلاجنز بالعمل
};

// ─── إعدادات الأمر *⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
handler.command  = /^(رسايل|رسايلي|msg-stats|مراسلات)$/i;
handler.group    = true;   // يعمل في المجموعات فقط
handler.fail     = null;
handler.exp      = 0;
handler.help     = ['رسايل @user', 'رسايلي'];
handler.tags = ['group', 'section4'];

export default handler;