import { prepareWAMessageMedia, generateWAMessageFromContent, getDevice } from '@whiskeysockets/baileys';
import { googleImage } from '@bochilteam/scraper';

const handler = async (m, { conn, text, usedPrefix }) => {
  const device = await getDevice(m.key.id);
  
  // قائمة الكلمات الممنوعة للحماية
  const badWords = ['caca', 'سكس', "اباحي", "مايا خليفه", "نيك", "شاذ", "شذوذ", "polla", 'porno', "porn", 'gore', 'cum', "semen", "puta", "puto", 'culo', "putita", "putito", "pussy", 'hentai', "pene", "coño", "asesinato", 'zoofilia', "mia khalifa", "desnudo", "desnuda", 'cuca', 'chocha', "muertos", "pornhub", "xnxx", "xvideos", "teta", "vagina", "Marsha May", "Misha Cross", "sexmex", 'furry', "furro", "furra", 'xxx', "rule34", "panocha", "pedofilia", "necrofilia", 'pinga', "horny", "ass", "nude", 'popo', "nsfw", "femdom", "futanari", "erofeet", "sexo", "sex", "yuri", "ero", "ecchi", 'blowjob', "anal", "ahegao", "pija", "verga", "trasero", "violation", "violacion", "bdsm", 'cachonda', "+18", 'cp', "Mia Marin", "lana rhoades", "cepesito", 'hot', "buceta", 'xxx'];

  // التحقق من وجود كلمات سيئة في طلب المستخدم
  if (badWords.some(word => m.text.toLowerCase().includes(word))) {
    return conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏️ استغفـــر ربــك احســـن*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
  }

  // التنبيه في حال عدم كتابة شيء للبحث عنه
  if (!text) {
    throw `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏️ اكتـــب اللـــي بتـــدور عليـــه بعــد الأمـــر*
*⌗╏⭑݂ مثـــال : ${usedPrefix}صـــوره eren*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
  }

  // التحقق من نوع الجهاز لدعم الأزرار (التفاعلية)
  if (device !== "desktop" && device !== "web") {
    const images = await googleImage(text);
    
    // جلب صورة عشوائية من نتائج البحث
    const mediaMessage = await prepareWAMessageMedia({
      image: { url: images.getRandom() }
    }, {
      upload: conn.waUploadToServer
    });

    const interactiveMessage = {
      body: {
        text: (`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ الصـــورة اللـــي بتـــدور عليهـــا : ${text}*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`).trim()
      },
      footer: {
        text: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*".trim()
      },
      header: {
        title: "*⌗╏ صــور مــن جــوجل*",
        subtitle: '',
        hasMediaAttachment: true,
        imageMessage: mediaMessage.imageMessage
      },
      nativeFlowMessage: {
        buttons: [{
          name: "quick_reply",
          buttonParamsJson: JSON.stringify({
            display_text: "صــورة تانيــة",
            id: ".image0 " + text
          })
        }],
        messageParamsJson: ''
      }
    };

    let msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: interactiveMessage
        }
      }
    }, {
      userJid: conn.user.jid,
      quoted: m
    });

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    });
    
  } else {
    // في حال كان المستخدم يستعمل واتساب ويب أو ديسكتوب (لأن الأزرار قد لا تعمل عليهما)
    await conn.sendFile(m.chat, "JoAnimi•Error.jpg", "error.jpg", "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏️ أســف، الـــأزرار التفاعليـــة ممكـــن متشتغلـــش علــى واتســـاب ويــب أو ديسكتـــاب*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
  }
};

handler.help = ["صوره"];
handler.tags = ["For Test"];
handler.command = /^(image0)$/i;

export default handler;