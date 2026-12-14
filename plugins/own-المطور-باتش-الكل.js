import fs from 'fs';
import path from 'path';

let listFiles = async () => {
    let directoryPath = path.join('plugins');

    try {
        // قائمة الملفات في الدليل
        let files = await fs.promises.readdir(directoryPath);

        // إذا لم يكن هناك ملفات في الدليل
        if (files.length === 0) {
            throw new Error('مفيــش ملفــات في الفولــدر.');
        }

        return files;
    } catch (err) {
        throw new Error(`فشــل فــي استـــرداد قائمـــة الملفـــات: ${err.message}`);
    }
};

let handler = async (m, { isROwner }) => {
    await m.reply(global.wait);
    if (!isROwner) return;

    try {
        let files = await listFiles();

        // إرسال قائمة أسماء الملفات كرسالة
        let fileListMessage = `*قايمــة الملفــات في الفولــدر*\n\n`;
        fileListMessage += files.join('\n');

        m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${fileListMessage}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    } catch (e) {
        console.error(`حدث خطأ أثناء عرض قائمة الملفات: ${e.message}`);
        m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏حصــل خطــأ وأنـــا بعـــرض الملفـــات : ${e.message}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
};

handler.help = ['listplugins'];
handler.tags = ['owner','section10'];
handler.command = /^(listplugins|lp|باتش-الكل)$/i;
handler.rowner = true;

export default handler;