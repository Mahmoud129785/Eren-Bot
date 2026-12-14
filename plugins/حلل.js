import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const handler = async (m, { text, conn, args, command, usedPrefix }) => {
    if (!text) {
        return conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ادخـــل لينـــك صــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);
    }

    try {
        const res = await fetch(text);

        if (!res.ok) {
            throw new Error(`فشــل فــي تحميـــل الرابـــط: ${res.statusText}`);
        }

        const body = await res.text();

        // التحقق من أن المحتوى ليس فارغًا
        if (!body || body.trim() === '') {
            return conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*المحتـــوى فاضـــي أو مينفعـــش يتعـــرض.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);
        }

        // تحديد مسار الملف
        const fileName = path.join(__dirname, 'content.html');

        // كتابة النص داخل الملف
        fs.writeFileSync(fileName, body, 'utf8');

        // قراءة الملف باستخدام readFileSync
        const fileBuffer = fs.readFileSync(fileName);

        // إرسال الملف HTML
        await conn.sendMessage(m.chat, {
            document: fileBuffer,
            fileName: 'content.html',
            mimetype: 'text/html',
            caption: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*النـــص اتكتـــب جــوه الملـــف واتبعـــت كـــ ملــف HTML.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
        }, { quoted: m });

        // حذف الملف بعد الإرسال لتوفير المساحة
        fs.unlinkSync(fileName);

    } catch (error) {
        console.error('مشكلــة في معالجــة النــص:', error);
        conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏خطــأ : ${error.message}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
    }
};

handler.command = /^(حلل)$/i;
export default handler;