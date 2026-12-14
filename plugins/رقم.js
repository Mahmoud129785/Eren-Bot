import axios from "axios";
import cheerio from '../core/cheerio.js';
import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys';

const BASE_URL = "https://receive-smss.com";
const DEFAULT_IMAGE = "https://files.catbox.moe/lhb86f.jpg";

const REQUEST_HEADERS = {
  Host: "receive-smss.com",
  Connection: "keep-alive",
  "sec-ch-ua": `"Not;A=Brand";v="99", "Android WebView";v="139", "Chromium";v="139"`,
  "sec-ch-ua-mobile": "?1",
  "sec-ch-ua-platform": `"Android"`,
  "Upgrade-Insecure-Requests": "1",
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 14; 22120RN86G Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.7258.160 Mobile Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
  dnt: "1",
  "accept-language": "ar;q=0.9,en-GB;q=0.8,en;q=0.7,en-US;q=0.6",
  "X-Requested-With": "mark.via.gp",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-User": "?1",
  "Sec-Fetch-Dest": "document",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  Cookie: "PHPSESSID=ov7ntv76kidirrscf51ct02p9l; phps=1757932960",
};

const getVirtualNumbers = async () => {
  try {
    const res = await axios.get(BASE_URL, { headers: REQUEST_HEADERS });
    const $ = cheerio.load(res.data);
    const numbers = [];
    $(".number-boxes-item").each((i, el) => {
      const number =
        $(el).find(".number-boxes-itemm-number").text().trim() ||
        $(el).find(".number-boxes-item-number").text().trim() ||
        $(el).find("الرقم").text().trim();
      const country =
        $(el).find(".number-boxes-item-country").text().trim() ||
        $(el).find(".country").text().trim() ||
        "Unknown";
      let href = $(el).find("a").attr("href") || "";
      if (href && !href.startsWith("http")) href = `${BASE_URL}${href}`;
      numbers.push({
        index: numbers.length + 1,
        number,
        country,
        link: href,
      });
    });
    return numbers;
  } catch {
    return [];
  }
};

const getMessagesForNumber = async (url) => {
  try {
    const headers = { ...REQUEST_HEADERS, Referer: BASE_URL };
    const res = await axios.get(url, { headers });
    const $ = cheerio.load(res.data);
    const messages = [];
    $(".row.message_details, .message_details").each((i, el) => {
      let code =
        $(el).find(".btn22cp1").attr("data-clipboard-text")?.trim() ||
        $(el).find(".msgg span b").text().trim() ||
        $(el).find(".msgg b").text().trim() ||
        "";
      let text = $(el).find(".msgg span").text().trim() || $(el).find(".msgg").text().trim() || "";
      if (code && text.includes(code)) text = text.replace(code, "").trim();
      const sender = $(el).find(".senderr a").text().trim() || $(el).find(".sender").text().trim() || "Unknown";
      const time = $(el).find(".time").text().trim() || $(el).find(".date").text().trim() || "";
      if (text || code || sender) {
        messages.push({ sender, text, code, time });
      }
    });
    return messages;
  } catch {
    return [];
  }
};

const userProgress = {};

let handler = async (m, { conn, text, command, usedPrefix }) => {
  const chatId = m.chat;

  if (command === "رقم") {
    await m.react("");
    const numbers = await getVirtualNumbers();
    if (!numbers.length) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏مقدرتـــش أجيـــب الأرقـــام مــن الموقـــع دلوقـــت*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
    userProgress[chatId] = { numbers };

    const countries = [...new Set(numbers.map((n) => n.country))];
    const rows = countries.map((c, i) => ({
      title: c,
      description: "",
      id: `${usedPrefix}اختر_دولة_${i}`,
    }));

    const mediaMessage = await prepareWAMessageMedia({ image: { url: DEFAULT_IMAGE } }, { upload: conn.waUploadToServer });
    const caption = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... ليستـــة الـــدول المتاحـــة (${countries.length})*
*⌗╏اختـــار البلـــد مــن اللستـــة*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
    const msg = generateWAMessageFromContent(
      chatId,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: { text: caption },
              footer: { text: '⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷' },
              header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "single_select",
                    buttonParamsJson: JSON.stringify({
                      title: "قايمــة البلــد",
                      sections: [{ title: "البلاد المتاحة", rows }],
                    }),
                  },
                ],
              },
            },
          },
        },
      },
      { userJid: conn.user.jid, quoted: m }
    );
    await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id });
    await m.react("");
    return;
  }

  if (command.startsWith("اختر_دولة_")) {
    await m.react("");
    const idx = parseInt(command.replace("اختر_دولة_", ""));
    const progress = userProgress[chatId];
    if (!progress || !progress.numbers) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ابـــدأ بالأمـــر : .رقم*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
    const countries = [...new Set(progress.numbers.map((n) => n.country))];
    const country = countries[idx];
    if (!country) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*البلـــد مــش موجـــود*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
    const numbers = progress.numbers.filter((n) => n.country === country);
    userProgress[chatId].selectedCountry = { name: country, index: idx };

    const rows = numbers.map((num) => ({
      title: num.number,
      description: num.country,
      id: `${usedPrefix}اختر_${num.index}`,
    }));

    const mediaMessage = await prepareWAMessageMedia({ image: { url: DEFAULT_IMAGE } }, { upload: conn.waUploadToServer });
    const caption = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... أرقـــام دولـــة : ${country} (${numbers.length})*
*⌗╏اختـــار الرقـــم الصحيـــح*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
    const msg = generateWAMessageFromContent(
      chatId,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: { text: caption },
              footer: { text: '⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷' },
              header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "single_select",
                    buttonParamsJson: JSON.stringify({
                      title: "قايمــة الأرقــام",
                      sections: [{ title: `أرقام ${country}`, rows }],
                    }),
                  },
                ],
              },
            },
          },
        },
      },
      { userJid: conn.user.jid, quoted: m }
    );
    await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id });
    await m.react("");
    return;
  }

  if (/^اختر_\d+$/i.test(command)) {
    await m.react("");
    const idx = parseInt(command.split("_")[1]);
    const progress = userProgress[chatId];
    if (!progress || !progress.numbers) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ابـــدأ بالأمـــر : .رقم*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
    const numberData = progress.numbers.find((n) => n.index === idx);
    if (!numberData) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*الرقـــم مــش موجـــود*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    userProgress[chatId].selectedNumber = numberData;
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... بجيـــب رسايـــل الرقـــم ${numberData.number}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    
    const msgs = await getMessagesForNumber(numberData.link);
    if (!msgs.length) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... مفيـــش رسايـــل للرقـــم ${numberData.number}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    let reply = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... رسايـــل الرقـــم ${numberData.number}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
    msgs.forEach((x, i) => {
      reply += `* الرسالة ${i + 1}*\n`;
      reply += `️ مــن: ${x.sender}\n`;
      if (x.text) reply += ` النـــص: ${x.text}\n`;
      if (x.code) reply += ` الكـــود: *${x.code}*\n`;
      if (x.time) reply += `⏰ الوقـــت: ${x.time}\n`;
      reply += `\n`;
    });
    reply += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

    const buttons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: " تحديث",
          id: `${usedPrefix}تحديث_${numberData.index}`,
        }),
      },
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: " رجوع",
          id: `${usedPrefix}رقم`,
        }),
      },
    ];

    const mediaMessage = await prepareWAMessageMedia({ image: { url: DEFAULT_IMAGE } }, { upload: conn.waUploadToServer });
    const msg = generateWAMessageFromContent(
      chatId,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: { text: reply },
              footer: { text: ` ${numberData.number}` },
              header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage },
              nativeFlowMessage: { buttons },
            },
          },
        },
      },
      { userJid: conn.user.jid, quoted: m }
    );
    await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id });
    await m.react("");
    return;
  }

  if (/^تحديث_\d+$/i.test(command)) {
    await m.react("");
    const idx = parseInt(command.split("_")[1]);
    const progress = userProgress[chatId];
    if (!progress || !progress.numbers) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ابـــدأ بالأمـــر : .رقم*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
    const numberData = progress.numbers.find((n) => n.index === idx) || progress.selectedNumber;
    if (!numberData) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*مفيـــش رقــم مختـــار*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... بحــدّث رسايـــل الرقـــم ${numberData.number}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    
    const msgs = await getMessagesForNumber(numberData.link);
    if (!msgs.length) {
      await m.react("");
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... مفيـــش رسايـــل جديـــدة للرقـــم ${numberData.number}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    let reply = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... رسايـــل الرقـــم ${numberData.number} اتحدثـــت*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
    msgs.forEach((x, i) => {
      reply += `* الرسالة ${i + 1}*\n`;
      reply += `️ مــن: ${x.sender}\n`;
      if (x.text) reply += ` النـــص: ${x.text}\n`;
      if (x.code) reply += ` الكـــود: *${x.code}*\n`;
      if (x.time) reply += `⏰ الوقـــت: ${x.time}\n`;
      reply += `\n`;
    });
    reply += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

    const buttons = [
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: "حدّث تانــي",
          id: `${usedPrefix}تحديث_${numberData.index}`,
        }),
      },
      {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: " رجوع",
          id: `${usedPrefix}رقم`,
        }),
      },
    ];

    const mediaMessage = await prepareWAMessageMedia({ image: { url: DEFAULT_IMAGE } }, { upload: conn.waUploadToServer });
    const msg = generateWAMessageFromContent(
      chatId,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: { text: reply },
              footer: { text: ` ${numberData.number}` },
              header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage },
              nativeFlowMessage: { buttons },
            },
          },
        },
      },
      { userJid: conn.user.jid, quoted: m }
    );
    await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id });
    await m.react("");
    return;
  }
};

handler.command = /^(رقم|اختر_دولة_\d+|اختر_\d+|تحديث_\d+)$/i;
handler.limit = true;
export default handler;