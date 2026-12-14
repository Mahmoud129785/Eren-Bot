import fs from 'fs';
import path from 'path';

const allowedNumbers = ['201064519768@s.whatsapp.net', '201064519768@s.whatsapp.net'];

const newAudioLink = 'https://qu.ax/uXJeD.mp3';

const handler = async (m, { conn }) => {
  if (!allowedNumbers.includes(m.sender)) {
    await conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الأمـــر ده للمطـــور بــس.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    }, { quoted: m });
    return;
  }

  const basePath = 'plugins';
  const files = fs.readdirSync(basePath).filter(file => file.endsWith('.js'));
  let changedFiles = 0;
  let totalReplaced = 0;
  let errors = [];

  // regex لروابط الصوت (mp3)
  const audioRegex = /https?:\/\/[^\s'"]+\.mp3/gi;

  for (let file of files) {
    const filePath = path.join(basePath, file);
    try {
      let content = fs.readFileSync(filePath, 'utf-8');
      const matches = [...content.matchAll(audioRegex)];

      if (matches.length > 0) {
        totalReplaced += matches.length;
        const newContent = content.replace(audioRegex, newAudioLink);
        fs.writeFileSync(filePath, newContent, 'utf-8');
        changedFiles++;
      }
    } catch (err) {
      errors.push({ file, error: err.message });
    }
  }

  let message = `*⌗╏لينكات الصوت اتغيرت في ${changedFiles} ملف.*\n*⌗╏اللينكات اللي اتغيرت : ${totalReplaced}*`;
  if (errors.length > 0) {
    message += `\nحصلــت أخطــاء في الملفــات دي\n`;
    errors.forEach(({ file, error }) => {
      message += `*⌗╏${file}: ${error}*\n`;
    });
  }

  await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
};

handler.help = ['بدل-الصوت'];
handler.tags = ['owner','section10'];
handler.command = /^بدل-الصوت$/i;
handler.owner = true;

export default handler;