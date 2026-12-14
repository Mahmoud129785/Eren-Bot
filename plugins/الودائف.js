//plugin by @johan
//recode by Obito owner (fix the scrape and make it support button) 
//scraped by my friend Malik
// *⎔ • ╃┉═━ ⌯ ━ ⊱⊰ ━ ⌯ ━═┉╄ • ⎔*~

import cheerio from '../core/cheerio.js';
import fetch from 'node-fetch';

let handler = async (m, { conn, text }) => {
  const listOptions = ["all", "download"];
  const [feature, inputs] = text ? text.split("|") : ["all"];

  if (!listOptions.includes(feature)) {
    return conn.reply(
      m.chat,
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*اختـــار خيـــار صــح*

*الخيـــارات المتاحـــة*
${listOptions.map((v) => ` ${v}`).join("\n")}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
      m
    );
  }

  if (feature === "all") {
    await conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*بجيـــب الوظايـــف... استنـــى شويـــة يــا بطــل*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
    try {
      let res = await scrapeData();

      const buttons = res.map((item, index) => ({
        header: "",
        title: ` ${item.title}`,
        description: `️ المشاهـــدات: ${item.views}`,
        id: `.alwadifa download|${index}`,
      }));

      conn.relayMessage(m.chat, {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: {
                title: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\nقايمـــة الوظايـــف المتاحـــة فــي المغـــرب\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯",
              },
              body: {
                text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اختـــار وظيفــة عشـــان تشـــوف تفاصيلهـــا*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯",
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "single_select",
                    buttonParamsJson: JSON.stringify({
                      title: " الوظائف",
                      sections: [
                        {
                          title: " الوظائف المتاحة",
                          highlight_label: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*",
                          rows: buttons,
                        },
                      ],
                    }),
                    messageParamsJson: "",
                  },
                ],
              },
            },
          },
        },
      }, {});
    } catch (e) {
      console.error(e);
      await conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنجيـــب الوظايـــف!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
    }
  }

  if (feature === "download") {
    if (!inputs) return conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ابعـــت رقــم الوظيفـــة أو لينكهـــا يــا بطــل*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
    await conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*بقـــرأ تفاصيـــل الوظيفـــة... استنـــى يــا أسطـــورة*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
    try {
      let res = await scrapeData();
      let url;

      if (/^\d+$/.test(inputs)) {
        url = res[parseInt(inputs)].link;
      } else {
        url = inputs;
      }

      let paragraphs = await getParagraphsFromURL(url);
      const content = paragraphs.length
        ? paragraphs.join("\n")
        : " *ما لقيتش تفاصيل للوظيفة دي!* ";

      await conn.reply(
        m.chat,
        `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*المعلومـــات*
${content}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
        m
      );
    } catch (e) {
      console.error(e);
      await conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنجيـــب التفاصيـــل!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
    }
  }
};

handler.help = ["وظيفة"];
handler.tags = ["morocco"];
handler.command = /^وظيفة$/i;
handler.limit = true;
export default handler;

//  سكرب الوظائف من الموقع
async function scrapeData() {
  const url = "http://alwadifa-maroc.com/";
  const response = await fetch(url);
  const html = await response.text();
  const $ = cheerio.load(html);
  const items = [];

  $(".bloc-content").each((index, element) => {
    const link = $(element).find("a:first-child").attr("href");
    const title = $(element).find("a:first-child").text().trim();
    const image = $(element).find("img").attr("src");
    const [info, views, comments] = $(element)
      .find("li")
      .map((i, el) => $(el).text().trim())
      .get();

    items.push({
      title,
      link: link.startsWith("/") ? `${new URL(url).origin}${link}` : link,
      image: image.startsWith("/") ? `${new URL(url).origin}${image}` : image,
      info,
      views,
      comments,
    });
  });

  return items;
}

//  جلب تفاصيل المقال
async function getParagraphsFromURL(url) {
  try {
    const response = await fetch(url);
    const data = await response.text();
    const $ = cheerio.load(data);
    const paragraphs = $("p")
      .map((index, element) => $(element).text().trim())
      .get();

    return paragraphs;
  } catch (error) {
    console.error("Error fetching or parsing the page:", error);
    return [];
  }
}