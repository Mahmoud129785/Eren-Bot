// كود يوزارات واتساب
// by izana
// كود شايفو يوزليس بس ناس عايزاه عمتا تفضلو

const FOOTER = "◜⏤͟͟͞͞ 𝐑𝐀𝐆𝐍𝐀 ˖࣪⃟❄️ 𝐁𝐎𝐓◞•";
const sessions = new Map();

// ─── توليد يوزر ثلاثي فقط ─────────────────────────────────────────────────────
function generateThreeDigitUsername() {
  // توليد رقم عشوائي من 100 إلى 999
  const num = Math.floor(Math.random() * 900) + 100;
  return num.toString();
}

async function checkUsernames(conn, usernames) {
  const { Boom } = await import('@hapi/boom');
  const { S_WHATSAPP_NET, getBinaryNodeChild } = await import('@whiskeysockets/baileys');

  const wMexQuery = (variables, queryId, query, generateMessageTag) => {
    return query({
      tag: "iq",
      attrs: { id: generateMessageTag(), type: "get", to: S_WHATSAPP_NET, xmlns: "w:mex" },
      content: [{
        tag: "query",
        attrs: { query_id: queryId },
        content: Buffer.from(JSON.stringify({ variables }), "utf-8"),
      }],
    });
  };

  const result = await wMexQuery({ usernames }, "27134626522840286", conn.query, conn.generateMessageTag);
  const child = getBinaryNodeChild(result, "result");

  if (child?.content) {
    const data = JSON.parse(child.content.toString());
    if (data.errors?.length) {
      throw new Boom(data.errors[0].message, { statusCode: data.errors[0].extensions?.error_code || 400 });
    }
    return data?.data?.xwa2_username_check_multi;
  }
  throw new Boom('فحــص اليوزرنــيم فشــل', { statusCode: 400 });
}

const handlerStart = async (m, { conn, text, usedPrefix }) => {
  if (sessions.get(m.sender)?.hunting) return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ᥲ һᥙᥒ𝗍 𝗂𐑈 ᥲᥣꭇᥱᥲժᥡ ꭇᥙᥒᥒ𝗂ᥒ𝗀, ᥙ᥉ᥱ .وقف-صيد 𝗍᥆ ᥉𝗍᥆ρ 𝗂𝗍*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯');

  const args = text?.split(' ') || [];
  const rounds = parseInt(args[0]) || 50; // عدد المحاولات (كل محاولة = 20 يوزر)

  sessions.set(m.sender, { hunting: true, found: [], tried: 0 });
  await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*ببـــدأ صيــد اليوزرنيمهـــات الثلاثيـــة...*\n*⌗╏الأرقـــام : 100-999*\n*⌗╏عــدد المحاولـــات : ${rounds} (${rounds * 20} يـــوزر)*\n*استنـــى النتايـــج...*\n*⌗╏ابعتـــ ${usedPrefix}وقــف-صيد عشـــان توقـــف*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯`);

  for (let i = 0; i < rounds; i++) {
    const session = sessions.get(m.sender);
    if (!session?.hunting) break;

    // توليد 20 يوزر ثلاثي
    const batch = Array.from({ length: 20 }, () => generateThreeDigitUsername());

    try {
      const res = await checkUsernames(conn, batch);
      const available = res.results.filter(r => r.response?.result === 'SUCCESS').map(r => r.username);

      if (available.length) {
        session.found.push(...available);
        await conn.sendMessage(m.chat, {
          text: `⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*اتلقيـــت يوزرنيمهـــات متاحـــة!*\n${available.map(u => ` ${u}`).join('\n')}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯`,
          footer: FOOTER
        });
      }

      session.tried += batch.length;
    } catch (e) {
      console.error('Hunt Error:', e.message);
      if (e.message?.includes('rate') || e.statusCode === 429) {
        await m.reply('⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏تــم إيقـــاف الصيـــد بسبـــب ꭇᥲ𝗍ᥱ ᥣ𝗂m𝗂𝗍 مــن واتســـاب*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯');
        break;
      }
    }

    await new Promise(r => setTimeout(r, 1500)); // تأخير بين الطلبات
  }

  const session = sessions.get(m.sender);
  await conn.sendMessage(m.chat, {
    text: `⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*الصيـــد خلــص*\n⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏𝗍ꭇ𝗂ᥱժ : ${session?.tried || 0} ᥙ᥉ᥱꭇᥒᥲmᥱ𐑈*\n*⌗╏المتـــاح : ${session?.found?.length || 0}*\n${session?.found?.length ? session.found.map(u => `• ${u}`).join('\n') : ''}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯`,
    footer: FOOTER
  });

  sessions.delete(m.sender);
};

const handlerStop = async (m) => {
  const session = sessions.get(m.sender);
  if (!session?.hunting) return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*مفيـــش صيــد شغـــال*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯');
  session.hunting = false;
  return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯\n*بــوقّــف الصيـــد...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🌕𝆺 ๋•   ┈─꯭─ ┈⌯');
};

var handler = async (m, { conn, text, usedPrefix, command, isOwner, isROwner }) => {
  switch (command) {
    case 'صيد':
      return handlerStart(m, { conn, text, usedPrefix });
    case 'وقف-صيد':
      {
        const extended = null; // أمر الطول اتشال
        if (extended?.hunting && (isOwner || isROwner || m.fromMe)) {
          extended.hunting = false;
          const local = sessions.get(m.sender);
          if (local?.hunting) local.hunting = false;
          return m.reply('*🛑 جاري إيقاف الصيد...*');
        }
        return handlerStop(m);
      }
  }
};

handler.command = /^(صيد|وقف-صيد)$/i;

export default handler;