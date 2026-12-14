import fs from 'fs';
import path from 'path';

const allowedNumbers = ['201064519768@s.whatsapp.net'];

// دالة للبحث في جميع الملفات بشكل تكراري
function getAllFiles(dirPath, arrayOfFiles = []) {
    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
        const filePath = path.join(dirPath, file);
        
        // تجاهل مجلدات معينة (اختياري)
        const ignoreDirs = ['node_modules', '.git', 'auth_session', 'jadibts', 'temp', 'tmp'];
        
        if (fs.statSync(filePath).isDirectory()) {
            if (!ignoreDirs.includes(file)) {
                arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
            }
        } else if (file.endsWith('.js') || file.endsWith('.json') || file.endsWith('.txt')) {
            arrayOfFiles.push(filePath);
        }
    });

    return arrayOfFiles;
}

const handler = async (m, { conn, text }) => {
    if (!allowedNumbers.includes(m.sender)) {
        await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*مسموحلكـــش تستخـــدم الأمـــر ده*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
        return;
    }

    if (!text || !text.includes('|')) {
        await conn.sendMessage(m.chat, {
            text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اكتـــب الأمـــر بالصيغـــة دي*\n\n*⌗╏`.بدل ᥆ᥣժ_ᥕ᥆ꭇժ|ᥒᥱᥕ_ᥕ᥆ꭇժ`*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
        }, { quoted: m });
        return;
    }

    const [oldWord, newWord] = text.split('|').map(s => s.trim());

    if (!oldWord || !newWord) {
        await conn.sendMessage(m.chat, {
            text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اتأكـــد إنــك كتبـــت الكلمتيـــن صــح (القديمـــة|الجديـــدة).*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
        }, { quoted: m });
        return;
    }

    if (oldWord === newWord) {
        await conn.sendMessage(m.chat, {
            text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الكلمتيـــن نفــس بعــض، مفيـــش حاجـــة تتبـــدّل.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
        }, { quoted: m });
        return;
    }

    await conn.sendMessage(m.chat, { 
        text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ꭇᥱρᥣᥲᥴ𝗂ᥒ𝗀...*\n*⌗╏”${oldWord}” ”${newWord}”*\n*بــدوّر فــي كــل ملفـــات السكربـــت...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` 
    }, { quoted: m });

    // البحث في كل السكربت
    const basePath = process.cwd(); // المجلد الرئيسي للمشروع
    const allFiles = getAllFiles(basePath);
    
    let changedFiles = 0;
    let totalChecked = 0;
    let errors = [];

    for (let filePath of allFiles) {
        totalChecked++;
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            if (content.includes(oldWord)) {
                const newContent = content.split(oldWord).join(newWord);
                fs.writeFileSync(filePath, newContent, 'utf-8');
                changedFiles++;
            }
        } catch (err) {
            errors.push({ file: filePath, error: err.message });
        }
    }

    let message = `*التبديــل تــم بنجــاح!*\n\n`;
    message += `*⌗╏الملفــات اللي اتفحصــت : ${totalChecked}*\n`;
    message += `*⌗╏ملفات اتعدلت : ${changedFiles}*\n`;
    message += `*⌗╏”${oldWord}” ”${newWord}”*\n`;
    
    if (changedFiles > 0) {
        message += `\nملاحظــة : الأحســن تعيــد تشغيــل البوت عشــان التغييــرات تتفعّــل`;
    }
    
    if (errors.length > 0) {
        message += `\n\n*⌗╏حصلت أخطاء في ${errors.length} ملف*\n`;
        errors.slice(0, 5).forEach(({ file, error }) => {
            message += `*⌗╏${path.basename(file)}: ${error}*\n`;
        });
        if (errors.length > 5) {
            message += `*⌗╏... و${errors.length - 5} ملف كمان*\n`;
        }
    }

    await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
};

handler.help = ['بدل <قديم>|<جديد>'];
handler.tags = ['owner','section10'];
handler.owner = true
handler.command = /^بدلن$/i;

handler.execOwner = true
export default handler;