import fs from 'fs';
import { sendMetaCode } from '../core/metareply.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let displayFileContent = async (filename) => {
    let filePath = path.join(__dirname, filename);

    try {
        await fs.promises.access(filePath, fs.constants.F_OK);
    } catch (err) {
        throw new Error(`الملـــف ${filename} غيــر موجـــود.`);
    }

    try {
        let fileContent = await fs.promises.readFile(filePath, 'utf8');
        return fileContent;
    } catch (err) {
        throw new Error(`فشــل فــي قـــراءة الملـــف ${filename}: ${err.message}`);
    }
};

let handler = async (m, { conn, isROwner, usedPrefix, command, text }) => {
    if (!isROwner) return;
    
    if (!text) {
        return m.reply(`🪽 يرجـــى تحديـــد اســم الملـــف\n مثـــال: ${usedPrefix + command} sticker.js`);
    }

    let filename = text.trim();
    if (!filename.endsWith('.js')) filename += '.js';

    try {
        let fileContent = await displayFileContent(filename);
        
        // إرسال محتوى الملف فقط بدون أي نص إضافي
        await sendMetaCode(conn, m, fileContent, { title: filename });
        
    } catch (e) {
        console.error(e);
        m.reply(` ${e.message}`);
    }
};

handler.help = ['viewplugin'];
handler.tags = ['owner','section10'];
handler.command = /^(gp|اعرض|عرض|viewplugin)$/i;
handler.rowner = true;

export default handler;