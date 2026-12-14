import fs from 'fs';
import path from 'path';

const handler = async (m, { conn, text }) => {
  if (!text) {
    await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اكتـــب الكلمـــة اللـــي عايـــز تبحـــث عنهـــا.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: m });
    return;
  }

  await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏جـــاري البحـــث عــن الكلمـــة فــي ملفـــات المســـار ρᥣᥙ𝗀𝗂ᥒ𐑈...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: m });

  const basePath = 'plugins'; // تحديد مسار المجلد
  const files = fs.readdirSync(basePath).filter(file => file.endsWith('.js')); // جميع الملفات داخل المجلد
  const matchedResults = [];
  let fileReadErrors = []; // لتسجيل الأخطاء أثناء قراءة الملفات

  // أنماط النصوص المسموح بها مع تطابق دقيق
  const validPatterns = [
    /^handler\.command\s*=\s*\/\^(tr)\$\/i/, // تطابق دقيق مع handler.command = /^(tr)$/i
    /^const\s+audioCommands\s*=\s*\[.*\]/, // السطر يبدأ بـ const
    /handler\.help\s*=\s*\[.*\]/, // handler.help = ['', '']
    /handler\.command\s*=\s*\/\^.*\$/i, // handler.command = /^()$/i
    /=\s*\[.*\]/, // = ['', '', '', '']
  ];

  for (let i = 0; i < files.length; i++) {
    const fileName = files[i];
    const filePath = path.join(basePath, fileName);

    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const fileLines = fileContent.split('\n'); // تقسيم المحتوى إلى أسطر

      fileLines.forEach((line, index) => {
        if (line.includes(text)) {
          // تحقق إذا كان السطر يطابق أحد الأنماط المحددة
          if (validPatterns.some(pattern => pattern.test(line))) {
            matchedResults.push({
              fileIndex: i + 1, // رقم الكود (ترتيب الملف)
              fileName,
              lineNumber: index + 1,
              lineContent: line.trim(),
            });
          }
        }
      });
    } catch (error) {
      fileReadErrors.push({ fileName, error: error.message });
    }
  }

  // عرض النتائج إذا تم العثور على شيء
  if (matchedResults.length > 0) {
    let responseMessage = `*⌗╏لقيـــت “${text}” فــي الملفـــات دي*\n\n`;
    matchedResults.forEach(({ fileIndex, fileName, lineNumber, lineContent }) => {
      responseMessage += `*⌗╏رقــم الكـــود : ${fileIndex}*\n*⌗╏الملـــف : ${fileName}*\n*⌗╏السطـــر : ${lineNumber}*\n*⌗╏السطـــر : ${lineContent}*\n\n`;
    });
    await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${responseMessage}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
  } else {
    // إذا لم يتم العثور على النص
    let errorMessage = `*⌗╏لــم يتــم العثـــور علــى ”${text}” فــي أي ملــف ضمــن المســـار ρᥣᥙ𝗀𝗂ᥒ𐑈.*\n`;

    // إضافة رسائل الأخطاء إذا كانت موجودة
    if (fileReadErrors.length > 0) {
      errorMessage += '\nأخطــاء وإحنا بنقــرأ بعــض الملفــات\n';
      fileReadErrors.forEach(({ fileName, error }) => {
        errorMessage += `*⌗╏الملـــف : ${fileName}*\n*⌗╏السبـــب : ${error}*\n`;
      });
    }

    await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${errorMessage}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
  }
};

handler.help = ['كشف'].map(v => v + ' *<الكلمة>*');
handler.tags = ['owner','section10'];
handler.command = /^(كشف)$/i;
handler.rowner = true;

export default handler;