import fs from 'fs';
import path from 'path';

// قائمة الأرقام المسموح لها بالتنفيذ
const allowedNumbers = [
  '201064519768',
'201064519768@s.whatsapp.net',
  '196211688661063@lid'
];

const handler = async (m, { conn, text }) => {
  const emoji = '';
  const signature = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*𝆹𝅥';

  if (!allowedNumbers.includes(m.sender)) {
    await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏${emoji} مــش مسمـــوح لــك تستخـــدم الأمـــر ده.*\n\n${signature}\n
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
    return;
  }

  if (!text || !text.includes('|')) {
    await conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏${emoji} اكتـــب الأمـــر بالشكـــل ده*\n\n*⌗╏.بدل ᥆ᥣժ_ᥕ᥆ꭇժ|ᥒᥱᥕ_ᥕ᥆ꭇժ*\n\n${signature}\n
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    }, { quoted: m });
    return;
  }

  const [oldWord, newWord] = text.split('|').map(s => s.trim());

  if (!oldWord || !newWord) {
    await conn.sendMessage(m.chat, {
      text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏${emoji} اتأكـــد إنــك كتبـــت الكلمتيـــن صــح (القديـــم|الجديـــد).*\n\n${signature}\n
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    }, { quoted: m });
    return;
  }

  const basePath = 'plugins';
  const files = fs.readdirSync(basePath).filter(file => file.endsWith('.js'));
  let changedFiles = 0;
  let errors = [];

  for (let file of files) {
    const filePath = path.join(basePath, file);
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      if (content.includes(oldWord)) {
        const newContent = content.split(oldWord).join(newWord);
        fs.writeFileSync(filePath, newContent, 'utf-8');
        changedFiles++;
      }
    } catch (err) {
      errors.push({ file, error: err.message });
    }
  }

  let message = `*⌗╏${emoji} اتغيـــر ”${oldWord}” بـ ”${newWord}” فـــي ${changedFiles} ملف.*\n`;
  if (errors.length > 0) {
    message += `\n*⌗╏${emoji} حصلـــت أخطـــاء فــي بعــض الملفـــات*\n`;
    errors.forEach(({ file, error }) => {
      message += `*⌗╏الملف : ${file}*\n*⌗╏خطأ : ${error}*\n`;
    });
  }
  message += `\n${signature}`;

  await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${message}\n
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
};

handler.help = ['بدل *<قديم>|<جديد>*'];
handler.tags = ['owner','section10'];
handler.command = /^بدل$/i;
handler.owner = true;

export default handler;