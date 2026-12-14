let toM = a => '@' + a.split('@')[0];

async function handler(m, { conn, groupMetadata }) {
    let ps = groupMetadata.participants.map(v => v.id);
    let a = ps[Math.floor(Math.random() * ps.length)];
    let b;
    do {
        b = ps[Math.floor(Math.random() * ps.length)];
    } while (b === a);

    const videoUrl = 'https://files.catbox.moe/z01ou6.mp4';

    let message = `* تـم الـإعـلان عـن جـريـمـة *\n\n` +
                  `*⌗╏القــاتل : ${toM(a)}*\n` +
                  `*⌗╏المقــتول : ${toM(b)}*\n\n` +
                  `*تـم الـقـبـض عـلـى الـمُـجـرم ️*\n\n` +
                  `> الأمر للمزاح فقط`;

    let buttons = [
        { buttonId: ".دفن", buttonText: { displayText: "ادفــن الضحيــة" }, type: 1 },
        { buttonId: ".ترك", buttonText: { displayText: "ســيبه مرمــي" }, type: 1 }
    ];

    let buttonMessage = {
        video: { url: videoUrl },
        caption: message,
        footer: "اختــار واحــد مــن الأزرار:",
        buttons: buttons,
        headerType: 4,
        mentions: [a, b]
    };

    await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
}

handler.help = ['formarpareja'];
handler.tags = ['main', 'fun'];
handler.command = ['قتل'];
handler.group = true;

export default handler;