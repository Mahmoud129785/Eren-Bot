// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import '@whiskeysockets/baileys';
import fs from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { spawn } from 'child_process';

let handler = async (m, { conn, usedPrefix, command }) => {
    try {
        const quoted = m.quoted ? m.quoted : m;
        const mime = (quoted.msg || quoted).mimetype || '';
        
        if (!mime.startsWith('video/')) {
            return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 رد عـلـى فـيـديـو لـتـحـويـلـه إلـى صـوت*
*⌗╏ ✦ مـثـال: .لـصـوت*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
        }

        await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 جـاري تـحـويـل الـفـيـديـو إلـى صـوت...*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
        
        await m.react('🪽');

        const videoBuffer = await quoted.download();
        if (!videoBuffer || videoBuffer.length === 0) {
            return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 فـشـل تـحـمـيـل الـفـيـديـو*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
        }

        const tempDir = tmpdir();
        const inputVideo = join(tempDir, `input_${Date.now()}.mp4`);
        const outputAudio = join(tempDir, `output_${Date.now()}.mp3`);

        try {
            await fs.writeFile(inputVideo, videoBuffer);
            await convertVideoToAudio(inputVideo, outputAudio);
            const audioBuffer = await fs.readFile(outputAudio);
            
            await conn.sendMessage(m.chat, {
                audio: audioBuffer,
                mimetype: 'audio/mpeg',
                fileName: `صوت_${Date.now()}.mp3`,
                caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 تـم تـحـويـل الـفـيـديـو إلـى صـوت*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`
            }, { quoted: m });
            
            await m.react('🪽');
            await cleanupFiles([inputVideo, outputAudio]);

        } catch (convertError) {
            console.error('خطأ في التحويل:', convertError);
            m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 فـشـل تـحـويـل الـفـيـديـو إلـى صـوت*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
        }

    } catch (error) {
        console.error('خطأ في الأمر:', error);
        m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 قـسـم الـتـحـويـل*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏ 🪽 حـدث خـطـأ: ${error.message || 'غـيـر مـعـروف'}*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
    }
};

async function convertVideoToAudio(inputPath, outputPath) {
    return new Promise((resolve, reject) => {
        const ffmpeg = spawn('ffmpeg', [
            '-i', inputPath,
            '-vn',
            '-acodec', 'libmp3lame',
            '-ab', '192k',
            '-ar', '44100',
            '-ac', '2',
            '-y',
            outputPath
        ]);

        ffmpeg.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`ffmpeg exited with code ${code}`));
            }
        });

        ffmpeg.on('error', (err) => {
            reject(err);
        });

        setTimeout(() => {
            ffmpeg.kill();
            reject(new Error('انتهت مهلة التحويل'));
        }, 30000);
    });
}

async function cleanupFiles(files) {
    try {
        for (const file of files) {
            await fs.unlink(file).catch(() => {});
        }
    } catch (error) {
        console.error('خطأ في تنظيف الملفات:', error);
    }
}

handler.command = ['لصوت', 'mp4tomp3', 'video2audio', 'فيديو2صوت']
export default safe('لصوت', handler);