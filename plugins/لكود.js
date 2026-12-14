// plugin by Johan 
// scrape by malik

import axios from "axios";

class Carbonara {
  constructor() {
    this.api = "https://carbonara.solopov.dev/api/cook";
    this.ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  }

  async generate({ code, lang, ...rest }) {
    if (!code) throw new Error("خانــة الكــود مينفــعش تفضل فاضيــة.");

    const body = {
      code,
      language: lang || "auto",
      theme: rest.theme || "seti",
      backgroundColor: rest.backgroundColor || "rgba(171, 184, 195, 1)",
      dropShadow: rest.dropShadow ?? true,
      dropShadowBlurRadius: rest.dropShadowBlurRadius || "68px",
      dropShadowOffsetY: rest.dropShadowOffsetY || "20px",
      exportSize: rest.exportSize || "2x",
      fontSize: rest.fontSize || "14px",
      fontFamily: rest.fontFamily || "Hack",
      lineNumbers: rest.lineNumbers ?? false,
      ...rest
    };

    const res = await axios.post(this.api, body, {
      headers: {
        "Content-Type": "application/json",
        "User-Agent": this.ua
      },
      responseType: "arraybuffer"
    });

    return {
      buffer: Buffer.from(res.data),
      contentType: res.headers["content-type"]
    };
  }
}

// ====================== MAIN COMMAND HANDLER ======================
let handler = async (m, { conn, text }) => {
  if (!text) return m.reply(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*مفيـــش كــود اتكتـــب.*

*⌗╏مثـــال الاستخـــدام*
*⌗╏.ᥴᥲꭇᑲ᥆ᥒ ᥴ᥆ᥒ᥉᥆ᥣᥱ.ᥣ᥆𝗀(”һᥱᥣᥣ᥆ ᥕ᥆ꭇᥣժ”);*

*اختـــار اللغـــة*
*⌗╏.carbon ᥣᥲᥒ𝗀 : ρᥡ𝗍һ᥆ᥒ ρꭇ𝗂ᥒ𝗍(”һᥱᥣᥣ᥆”)*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  );

  // تحديد اللغة إذا وُجدت مثل lang:js
  let lang, code;
  if (text.startsWith("lang:")) {
    const split = text.split(" ");
    lang = split[0].replace("lang:", "").trim();
    code = split.slice(1).join(" ");
  } else {
    code = text;
  }

  try {
    const api = new Carbonara();
    const result = await api.generate({ code, lang });

    await conn.sendFile(
      m.chat,
      result.buffer,
      "carbon.png",
      "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*صـــورة الكـــود اتعملـــت بنجـــاح!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯",
      m
    );

  } catch (e) {
    m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنعمـــل الصـــورة*\n${e.message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }
};

handler.help = handler.command = ['لكود'];
handler.tags = ['tools'];
handler.limit = true;

export default handler;


// ====================== GUIDE COMMAND ======================
let guide = async (m) => {
  const GUID = "GUID-CARBON-IMAGE-2025";

  return m.reply(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏محـــول الكـــود إلــى صـــورة (ᥴᥲꭇᑲ᥆ᥒ)*
*⌗╏𝗂ժ : ${GUID}*

*الخصيصـــة دي بتحـــوّل الكـــود اللـــي بتكتبـــه لصـــورة احترافيـــة بتنسيـــق حلــو*
*⌗╏مشابهـــة لمواقـــع ᥴᥲꭇᑲ᥆ᥒ و ꭇᥲᥡ.᥉᥆*
*مفيـــدة للمشاركـــة أو الشـــرح أو عــرض الكـــود.*

*⌗╏طريقـــة الاستخـــدام*
*الاستخـــدام العـــادي*
*⌗╏.ᥴᥲꭇᑲ᥆ᥒ ᥴ᥆ᥒ᥉᥆ᥣᥱ.ᥣ᥆𝗀(”һᥱᥣᥣ᥆ ᥕ᥆ꭇᥣժ”)*

*⌗╏مـــع لغـــة*
*⌗╏.carbon ᥣᥲᥒ𝗀 : ρᥡ𝗍һ᥆ᥒ ρꭇ𝗂ᥒ𝗍(”һᥱᥣᥣ᥆ 𝖿ꭇ᥆m ρᥡ𝗍һ᥆ᥒ”)*

*كــود متعـــدد السطـــور*
*⌗╏.ᥴᥲꭇᑲ᥆ᥒ*
*⌗╏𝖿ᥙᥒᥴ𝗍𝗂᥆ᥒ 𝗍ᥱ᥉𝗍(){*
*⌗╏ꭇᥱ𝗍ᥙꭇᥒ ”᥆ƙ”*

*⌗╏الثيـــم الافتراضـــي : ᥉ᥱ𝗍𝗂*
*⌗╏مصـــدر ال ᥲρ𝗂 : ᥴᥲꭇᑲ᥆ᥒᥲꭇᥲ.᥉᥆ᥣ᥆ρ᥆᥎.ժᥱ᥎*

*لــو واجهتـــك أي مشكلـــة، اتأكـــد مــن صيغـــة الكـــود وجـــرب تانـــي.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  );
};

guide.help = guide.command = ['carbonguide'];
guide.tags = ['tools'];
guide.limit = false;

export { guide };