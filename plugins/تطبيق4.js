import axios from "axios";
import { generateWAMessageFromContent } from "@whiskeysockets/baileys";

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return conn.sendMessage(m.chat, {
    image: { url: "https://telegra.ph/file/ce7a422f926a8ab58a724.jpg" },
    caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*تحميـــل التطبيقـــات*\n\n*اكتـــب اســم التطبيـــق اللـــي عايـــز تــدوّر عليـــه!*\n\n*⌗╏مثـــال*\n*⌗╏${usedPrefix + command} 𝖿ᥲᥴᥱᑲ᥆᥆ƙ ᥣ𝗂𝗍ᥱ*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  }, { quoted: m });

  await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });

  try {
    let res = await axios.get(`https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(text)}&limit=50`);
    const data = res.data?.datalist?.list;

    if (!data || data.length === 0) throw " لم يتم العثور على تطبيقات!";

    const sections = data.map((app, i) => ({
      title: ` ${app.name} - ${app.file?.vername || 'N/A'}`,
      rows: [
        {
          title: "حمّــل التطبيــق",
          description: ` الحجـــم: ${app.size}\n التنزيلـــات: ${app.stats?.downloads || 0}`,
          id: `${usedPrefix}تطبيق3 ${app.package}`
        }
      ]
    }));

    const interactiveMessage = {
      body: { text: ` *تم العثور على ${data.length} تطبيقًا*\n\n *اختر تطبيقًا للتحميل:*` },
      footer: { text: " Aptoide Downloader" },
      header: { imageMessage: { url: "https://telegra.ph/file/ce7a422f926a8ab58a724.jpg" } },
      nativeFlowMessage: {
        buttons: [
          {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
              title: 'لستة التطبيقات',
              sections
            })
          }
        ],
        messageParamsJson: ''
      }
    };

    let msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: { message: { interactiveMessage } }
    }, { userJid: conn.user.jid, quoted: m });

    conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
    await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });

  } catch (e) {
    console.error(e);
    return conn.sendMessage(m.chat, {
      image: { url: "https://telegra.ph/file/ce7a422f926a8ab58a724.jpg" },
      caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنـــدوّر!*\n\n*⌗╏السبـــب : ${e.message || e}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    }, { quoted: m });
  }
};

handler.command = /^تطبيق4$/i;
handler.help = ["apk <اسم التطبيق>"];
handler.tags = ["downloader"];
export default handler;