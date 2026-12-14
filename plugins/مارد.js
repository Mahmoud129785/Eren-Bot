import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
/*
كود لعبة المارد الازرق 
by api : obito mr
https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C
*/

import axios from "axios";

let handler = async function (m, { text, conn }) {
  if (!conn.aki) conn.aki = {};
  const sessionKey = `${m.chat}-${m.sender}`;
  const session = conn.aki[sessionKey];

  if (!text) {
    const buttons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({ display_text: " المساعدة", id: ".مارد المساعدة" }),
      },
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({ display_text: "ابــدأ اللعبــة", id: ".مارد ابدا" }),
      },
    ];

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.create({
              body: proto.Message.InteractiveMessage.Body.create({
                text: "*عــايز تبــدأ لعبة المــارد؟*",
              }),
              footer: proto.Message.InteractiveMessage.Footer.create({
                text: "*اختــار واحــد مــن الخيــارات دي :*",
              }),
              header: proto.Message.InteractiveMessage.Header.create({
                hasMediaAttachment: false,
                title: "لعبة المــارد الأزرق..",
              }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                buttons,
              }),
            }),
          },
        },
      },
      {}
    );

    return await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
  }

  if (text === "المساعدة") {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*دليـــل أوامـــر لعبـــة المـــارد*\n\n*⌗╏.مارد ابـــدا بــدء اللعبـــة*\n*⌗╏.مارد نعــم / لــا / لــا أعـــرف / ربمـــا / ربمـــا لــا إرســـال إجابـــة*\n*⌗╏.مارد رجـــوع الرجـــوع للسؤـــال السابـــق*\n*⌗╏.مارد حــذف حــذف الجلســـة الحاليـــة*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }

  if (text === "ابدا") {
    try {
      const { data } = await axios.post(`${api_obito}/akinator_start`);
      if (!data.session || !data.signature) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فشــل بــدء الجلســـة.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

      conn.aki[sessionKey] = {
        session: data.session,
        signature: data.signature,
        step: 0,
        progression: 0,
      };

      return sendQuestion(m.chat, data.question, data.akitude_url || null, m);
    } catch (err) {
      console.error(err);
      return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنبـــدأ اللعبـــة*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    }
  }

  if (text === "حذف") {
    if (!session) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش جلســـة شغالـــة*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    delete conn.aki[sessionKey];
    return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الجلســـة اتمسحـــت بنجـــاح*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
  }

  if (text === "رجوع") {
    if (!session) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش جلســـة شغالـــة*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    try {
      const { data } = await axios.post(`${api_obito}/akinator_back`, {
        session: session.session,
        signature: session.signature,
        step: session.step,
        progression: session.progression,
        cm: "false",
      });

      conn.aki[sessionKey].step = data.step;
      conn.aki[sessionKey].progression = data.progression;

      return sendQuestion(m.chat, data.question, data.akitude_url || null, m);
    } catch (err) {
      console.error(err);
      return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مينفعـــش ترجـــع دلوقـــت*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    }
  }

  const answers = { "نعم": 0, "لا": 1, "معرفش": 2, "ربما": 3, "يمكن لأ": 4 };
  if (answers.hasOwnProperty(text)) {
    if (!session) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ᥒ᥆ ᥲᥴ𝗍𝗂᥎ᥱ ᥉ᥱ᥉᥉𝗂᥆ᥒ ᥒ᥆ᥕ, ᥉𝗍ᥲꭇ𝗍 ᥆ᥒᥱ ᥕ𝗂𝗍һ .مارد ابـــدا*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

    try {
      const { data } = await axios.post(`${api_obito}/akinator_answer`, {
        session: session.session,
        signature: session.signature,
        step: session.step,
        progression: session.progression,
        answer: answers[text],
        cm: "false",
        sid: "NaN",
        question_filter: "string",
      });

      if (data.name_proposition) {
        delete conn.aki[sessionKey];
        return conn.sendMessage(
          m.chat,
          {
            image: { url: data.photo },
            caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*أفتكـــر إنــك بتفكـــر فــي*\n${data.name_proposition}\n${data.description_proposition || 'مفيش وصف'}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
          },
          { quoted: m }
        );
      }

      conn.aki[sessionKey].step = data.step;
      conn.aki[sessionKey].progression = data.progression;

      return sendQuestion(m.chat, data.question, data.akitude_url || null, m);
    } catch (err) {
      console.error(err);
      return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنجـــاوب*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    }
  }

  async function sendQuestion(jid, question, imgUrl, quoted) {
    try {
      const buttons = [
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "نعم", id: ".مارد نعم" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "لا", id: ".مارد لا" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "معرفش", id: ".مارد لا أعرف" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "ربما", id: ".مارد ربما" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "يمكن لأ", id: ".مارد ربما لا" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "↩️ رجوع", id: ".مارد رجوع" }) },
        { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: " حذف", id: ".مارد حذف" }) },
      ];

      const caption = `*المــارد الأزرق*\n*ســؤال المــارد*\n*⌗╏${question || "️ The question was not found."}*\n*اختــار إجابتــك مــن الأزرار اللي تحت*`;

      const content = {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.create({
              body: proto.Message.InteractiveMessage.Body.create({ text: caption }),
              footer: proto.Message.InteractiveMessage.Footer.create({ text: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*" }),
              header: proto.Message.InteractiveMessage.Header.create({
                title: "المــارد الأزرق",
                hasMediaAttachment: !!imgUrl,
                ...(imgUrl ? { imageMessage: await prepareWAMessageMedia({ image: { url: imgUrl } }, { upload: conn.waUploadToServer }) } : {}),
              }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                buttons,
              }),
            }),
          },
        },
      };

      const msg = generateWAMessageFromContent(jid, content, {});
      await conn.relayMessage(jid, msg.message, { messageId: msg.key.id });
    } catch (e) {
      console.error(e);
      return conn.sendMessage(jid, { text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مشكلـــة وإحنـــا بنعـــرض السؤـــال.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯" }, { quoted });
    }
  }
};

const api_obito = "https://mr-obito-api.vercel.app/api";

handler.command = /^مارد$/i;
export default handler;