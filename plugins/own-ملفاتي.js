import { decoLine } from '../core/deco.js'
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { generateWAMessageFromContent } from '@whiskeysockets/baileys';

// ═══════════════════════════════════════════════════
// 🪽 الإعدادات
// ═══════════════════════════════════════════════════
const ROOT_DIR = process.cwd(); 
const ZIP_DIR = path.join(ROOT_DIR, 'tmp_zips'); 
const SESSION_TTL = 10 * 60 * 1000; 

if (!fs.existsSync(ZIP_DIR)) fs.mkdirSync(ZIP_DIR, { recursive: true });
const sessions = new Map();

// ═══════════════════════════════════════════════════
// 🪽 الزخرفة
// ═══════════════════════════════════════════════════
const SEPARATOR = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

function wrap(text) {
  return `${SEPARATOR}\n\n${String(text).split('\n').map(decoLine).join('\n')}\n\n${SEPARATOR}`;
}

// ═══════════════════════════════════════════════════
// 🪽 جلب قائمة الملفات الأساسية
// ═══════════════════════════════════════════════════
function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(file => {
    if (file.startsWith('.') || file === 'node_modules' || file === 'tmp_zips') return false;
    return true;
  });
}

// ═══════════════════════════════════════════════════
// 🪽 ضغط الملفات
// ═══════════════════════════════════════════════════
const SKIP_NAMES = new Set(['node_modules', 'tmp_zips', '.git']);

function addToZip(zip, absPath, relPath) {
  let stat;
  try { stat = fs.statSync(absPath); } catch { return; }
  if (stat.isDirectory()) {
    let entries = [];
    try { entries = fs.readdirSync(absPath).filter(f => !SKIP_NAMES.has(f)); } catch { return; }
    if (!entries.length) { zip.folder(relPath); return; }
    for (const entry of entries) addToZip(zip, path.join(absPath, entry), path.posix.join(relPath, entry));
    return;
  }
  if (!stat.isFile()) return;
  try { zip.file(relPath, fs.readFileSync(absPath)); } catch {}
}

async function zipFiles(files) {
  const zipName = `bot_files_${Date.now()}.zip`;
  const zipPath = path.join(ZIP_DIR, zipName);
  const zip = new JSZip();
  for (const file of files) {
    const absPath = path.join(ROOT_DIR, file);
    if (!fs.existsSync(absPath)) continue;
    addToZip(zip, absPath, file);
  }
  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  fs.writeFileSync(zipPath, buffer);
  return { zipPath, zipName };
}

// ═══════════════════════════════════════════════════
// 🪽 إنشاء القائمة التفاعلية (الخارجية)
// ═══════════════════════════════════════════════════
async function sendSelectionMenu(conn, m, files, selected = []) {
  const buttons = [];

  // أزرار اختيار الملفات
  files.forEach((file) => {
    const isDir = fs.statSync(path.join(ROOT_DIR, file)).isDirectory();
    const isSelected = selected.includes(file);
    const icon = isDir ? '🪽' : '🪽';
    const check = isSelected ? '🪽 ' : '🪽 ';

    // لو تم اختياره، الزر بيشيله. لو لأ، الزر بيضيفه
    const action = isSelected ? 'remove' : 'add';
    const displayText = `${check}${icon} ${file}`;

    // نستخدم الأزرار السريعة (Quick Reply) عشان تظهر كأزرار خارجية
    buttons.push({
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({
        display_text: displayText,
        id: `.تحديد_ملف ${action} ${file}`
      })
    });
  });

  // زر "تم" وزر "مسح الكل"
  buttons.push({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: '🪽 تم - اكتمل الإرسال',
      id: '.تحديد_ملف done'
    })
  });

  if (selected.length > 0) {
    buttons.push({
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({
        display_text: '🪽 إلغاء التحديد',
        id: '.تحديد_ملف clear'
      })
    });
  }

  const selectedList = selected.length > 0 
    ? selected.map(f => `• ${f}`).join('\n') 
    : 'مفيش ملفات مختارة دلوقتي.';

  const text = wrap(
    `🪽 *اختر الملفات اللي عايزها:*\n\n` +
    `🪽 *المحدد حالياً (${selected.length}):*\n${selectedList}\n\n` +
    `🪽 اضغط على الملف عشان تضيفه أو تشيله، ولما تخلص اضغط "تم".`
  );

  const msg = generateWAMessageFromContent(m.chat, {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          body: { text: text },
          footer: { text: SEPARATOR },
          header: { hasMediaAttachment: false },
          nativeFlowMessage: { buttons: buttons }
        }
      }
    }
  }, { userJid: conn.user.jid, quoted: m });

  await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

// ═══════════════════════════════════════════════════
// 🪽 المعالج الرئيسي
// ═══════════════════════════════════════════════════
export default async function handler(m, { conn, text, usedPrefix, command }) {
  const cmd = String(command || '').toLowerCase();

  // ─── الأمر الرئيسي: عرض الملفات ───
  if (cmd === 'ملفاتي' || cmd === 'files') {
    const files = listFiles(ROOT_DIR);
    if (!files.length) return m.reply(wrap('*⌗╏مفيش ملفات.*'));

    // إنشاء جلسة جديدة
    sessions.set(m.sender, { files, selected: [], at: Date.now() });
    for (const [k, v] of sessions) {
      if (Date.now() - v.at > SESSION_TTL) sessions.delete(k);
    }

    await m.react('🪽');
    return sendSelectionMenu(conn, m, files, []);
  }

  // ─── أمر تحديد الملفات ───
  if (cmd === 'تحديد_ملف') {
    const sess = sessions.get(m.sender);
    if (!sess) return m.reply(wrap('*⌗╏الجلسة خلصت، اكتب `.ملفاتي` تاني.*'));

    // استخراج الأمر من النص (action + filename)
    // مثال: add index.js أو remove lib أو done
    const parts = String(text || '').trim().split(' ');
    const action = parts[0];
    
    // تحديث وقت الجلسة
    sess.at = Date.now();

    // ─── إضافة ملف ───
    if (action === 'add') {
      const file = parts.slice(1).join(' '); // عشان لو اسم الملف فيه مسافات
      if (sess.files.includes(file) && !sess.selected.includes(file)) {
        sess.selected.push(file);
      }
      return sendSelectionMenu(conn, m, sess.files, sess.selected);
    }

    // ─── إزالة ملف ───
    if (action === 'remove') {
      const file = parts.slice(1).join(' ');
      sess.selected = sess.selected.filter(f => f !== file);
      return sendSelectionMenu(conn, m, sess.files, sess.selected);
    }

    // ─── مسح الكل ───
    if (action === 'clear') {
      sess.selected = [];
      return sendSelectionMenu(conn, m, sess.files, sess.selected);
    }

    // ─── تم (ضغط وإرسال) ───
    if (action === 'done') {
      if (sess.selected.length === 0) {
        return m.reply(wrap('*⌗╏مفيش ملفات مختارة، اختر ملف الأول.*'));
      }

      await m.react('⏳');
      const statusMsg = await conn.sendMessage(m.chat, { text: wrap('*⌗╏بضغط الملفات*...*') }, { quoted: m });

      try {
        const { zipPath, zipName } = await zipFiles(sess.selected);
        try { await conn.sendMessage(m.chat, { delete: statusMsg.key }); } catch {}
        await m.react('🪽');

        const buffer = fs.readFileSync(zipPath);
        await conn.sendMessage(m.chat, {
          document: buffer,
          fileName: zipName,
          mimetype: 'application/zip',
          caption: wrap(
            `*⌗╏الملفـــات اتحفظـــت واتبعتـــت*\n\n*⌗╏العـــدد : ${sess.selected.length}*\n*⌗╏الحجـــم : ${(buffer.length / 1024).toFixed(1)} ƙᑲ*\n\n*⌗╏الملفـــات*\n${sess.selected.map(f => `• ${f}`).join('\n')}`
          ),
        }, { quoted: m });

        fs.unlinkSync(zipPath);
        sessions.delete(m.sender); // إنهاء الجلسة بعد الإرسال

      } catch (error) {
        console.error('[Files]', error);
        try { await conn.sendMessage(m.chat, { delete: statusMsg.key }); } catch {}
        await m.react('🪽');
        await m.reply(wrap(`*⌗╏الضغـــط فشــل*\n🪽 ${error.message}`));
      }
    }
  }
}

handler.help = ['ملفاتي'];
handler.tags = ['owner', 'tools','section10'];
handler.command = /^(ملفاتي|files|تحديد_ملف)$/i;
handler.owner = true;
handler.execOwner = true
