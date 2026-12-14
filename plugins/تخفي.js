let handler = async (m, { conn, isBotAdmin, usedPrefix, command }) => {
  try {
    if (!m.quoted) {
      return m.reply(
        `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏طريقـــة استخـــدام الأمـــر ”${command}”*

*⌗╏اعمـــل ريبلـــاي علــى ميديـــا (صـــورة، فيديـــو، صــوت، ستيكـــر، ملــف) وبعدهـــا ابعـــت الأمـــر ”${command}”.*
*البـــوت هيعيـــد إرســـال الميديـــا عشـــان تتشـــاف مــرة واحـــدة بــس، وبعدهـــا يمســـح الأصلـــي تلقائـــيًا.*

*⌗╏مثـــال*
*ابعـــت صـــورة أو فيديـــو فــي الشـــات.*
*اعمـــل ريبلـــاي علــى الصـــورة واكتـــب*
  \`${usedPrefix + command}\`
*البـــوت هيخليهـــا ”مــرة واحـــدة” وبعدهـــا يمســـح النسخـــة الأصليـــة.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
      );
    }

    const mtype = m.quoted.mtype;
    const settings = {
      'audioMessage': { viewOnce: true },
      'videoMessage': { viewOnce: true },
      'imageMessage': { viewOnce: true },
      'stickerMessage': { isAvatar: true },
      'documentMessage': { viewOnce: true }
    };

    if (settings[mtype]) {
      let doc = m.quoted.mediaMessage;
      Object.assign(doc[mtype], settings[mtype]);
      await conn.relayMessage(m.chat, doc, { quoted: m });

      const sender = m.quoted.sender ? m.message.extendedTextMessage.contextInfo.participant : m.key.participant;
      const msgId = m.quoted.id ? m.message.extendedTextMessage.contextInfo.stanzaId : m.key.id;

      if (isBotAdmin) {
        return conn.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: msgId, participant: sender }});
      } else {
        return conn.sendMessage(m.chat, { delete: m.quoted.vM.key });
      }
    } else {
      throw "نــوع الميديــا ده مش مدعــوم للأمــر ده!";
    }
  } catch {
    throw 'حصلــت مشكلــة وإحنا بنشغّــل الأمــر!';
  }
};

handler.help = ['1time', 'تخفي', 'NaN'];
handler.tags = ['الأدوات'];
handler.command = /^(1time|تخفي|NaN)$/i;

export default handler;