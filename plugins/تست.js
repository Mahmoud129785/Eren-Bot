/**
 * فيديو دائري — ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍
 * يبعت فيديو على شكل رسالة صوتية دائرية (ptv). بيشتغل بـ .تست وكمان بكلمة تست لوحدها.
 *
 * Api By Johan Dev
 * Code By Johan Dev
 * قناة المطور: https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C
 */

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const VIDEO_PATH = join(__dirname, '..', 'media', 'test.mp4');

const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*';

const box = (...lines) => `${TOP}\n${lines.join('\n')}\n${TOP}\n${FOOT}`;
const line = (txt) => `*⌗╏${txt}*`;

async function sendPtv(conn, m) {
  try {
    if (!existsSync(VIDEO_PATH)) {
      return m.reply(box(line('الفيديو مش موجود على السيرفر')));
    }

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    const buffer = readFileSync(VIDEO_PATH);

    await conn.sendMessage(
      m.chat,
      { video: buffer, mimetype: 'video/mp4', ptv: true, gifPlayback: false },
      { quoted: m }
    );

    await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
  } catch (err) {
    console.error('[PTV ERROR]', err);
    await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
    m.reply(box(line(`حصــل خطــأ : ${err.message || err}`)));
  }
}

let handler = async (m, { conn }) => {
  if (typeof m.text === 'string' && m.text.trim() === 'تست') return;
  await sendPtv(conn, m);
};

handler.raw = async (m, { conn }) => {
  if (typeof m.text !== 'string') return;
  if (m.text.trim() !== 'تست') return;
  await sendPtv(conn, m);
};

handler.help = ['تست'];
handler.tags = ['tools'];
handler.command = /^(تست|test)$/i;

export default handler;
