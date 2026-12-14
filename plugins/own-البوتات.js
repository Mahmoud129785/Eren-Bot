// أمر البوتات: يعرض كل الأرقام المنصّبة وحالة كل واحد (متصل / غير متصل)
// إصلاح: الكود القديم كان بيقرأ من مجلد اسمه CONNECTION وهو مش موجود في البوت،
// فالقائمة كانت دايمًا فاضية. دلوقتي بيقرأ jadibts/<number>/creds.json + الجلسة الرئيسية،
// وبيطابق مع الاتصالات الحقيقية في global.conns عشان يعرف مين متصل فعلًا.
import fs from 'fs';
import path from 'path';

const LINE = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';
const FOOTER = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*';
const JADIBTS_DIR = './jadibts';
const MAIN_CREDS = './Sessions/Principal/creds.json';

if (!global.botSessions) global.botSessions = {};

const digitsOf = (s) => String(s || '').split(':')[0].split('@')[0].replace(/\D/g, '');
const isOpen = (c) => { try { return c?.ws?.socket?.readyState === 1 } catch { return false } };
const jidOf = (c) => c?.user?.jid || c?.user?.id || '';

function readCreds(file) {
  try {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    const number = digitsOf(c?.me?.id);
    if (!number) return null;
    return {
      number,
      name: c?.me?.name || '',
      jid: c?.me?.id || (number + '@s.whatsapp.net'),
      registered: c?.registered === true,
    };
  } catch (e) {
    return null;
  }
}

function liveConns(handlerConn) {
  const out = [];
  for (const c of [global.conn, handlerConn, ...(global.conns || [])]) {
    if (!c || !c.user) continue;
    if (out.some(x => x === c)) continue;
    out.push(c);
  }
  return out;
}

function collectBots(handlerConn) {
  const bots = new Map();

  // 1) الأرقام المنصّبة على الديسك
  const credFiles = [];
  try {
    for (const dir of fs.readdirSync(JADIBTS_DIR)) {
      const f = path.join(JADIBTS_DIR, dir, 'creds.json');
      if (fs.existsSync(f)) credFiles.push({ file: f, main: false });
    }
  } catch (e) {}
  if (fs.existsSync(MAIN_CREDS)) credFiles.push({ file: MAIN_CREDS, main: true });

  for (const item of credFiles) {
    const c = readCreds(item.file);
    if (!c) continue;
    const rec = bots.get(c.number) || {
      number: c.number, name: '', jid: c.jid, main: item.main,
      installed: true, connected: false, path: item.file,
    };
    if (c.name && !rec.name) rec.name = c.name;
    if (!rec.jid) rec.jid = c.jid;
    bots.set(c.number, rec);
  }

  // 2) المتصلين فعليًا (حتى لو الكريدات مش على الديسك)
  for (const c of liveConns(handlerConn)) {
    const number = digitsOf(jidOf(c));
    if (!number) continue;
    const rec = bots.get(number) || {
      number, name: '', jid: jidOf(c), main: c === global.conn,
      installed: false, connected: false, path: '',
    };
    rec.connected = isOpen(c);
    if (!rec.jid) rec.jid = jidOf(c);
    if (!rec.name && c.user?.name) rec.name = c.user.name;
    bots.set(number, rec);
  }

  return [...bots.values()].sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.number.localeCompare(b.number));
}

function formatList(bots, usedPrefix) {
  const main = bots.find(b => b.main);
  const subs = bots.filter(b => !b.main);
  const connectedSubs = subs.filter(b => b.connected).length;
  let out = LINE + '\n*⌗╏ᑲ᥆𝗍𐑈*\n';
  out += '*⌗╏الرئيسي: ' + (main ? main.number + (main.connected ? ' 🪽 متصل' : ' 🪽 غير متصل') : 'غير معروف') + '*\n';
  out += '*⌗╏سب-بوتات منصّبة: ' + subs.length + ' · متصلة: ' + connectedSubs + '*\n';
  if (!subs.length) {
    out += '\n*⌗╏مفيش ولا سب-بوت منصّب حاليًا*\n*⌗╏نصّب رقم بالأمر ' + usedPrefix + 'تنصيب <رقم> وبعدها ابعت ' + usedPrefix + 'البوتات تاني*\n';
  } else {
    out += '\n' + subs.map((b, i) =>
      '*⌗╏' + (i + 1) + '. ' + b.number + '*\n*⌗╏' + (b.connected ? '🪽 متصل' : '🪽 غير متصل') + (b.name ? ' · ' + b.name : '') + '*'
    ).join('\n') + '\n';
    out += '\n*⌗╏' + usedPrefix + 'شاتات <رقم> لعرض شاتات البوت*\n';
  }
  return out + FOOTER + '\n' + LINE;
}

async function getChatsForBot(botConn) {
  const allChats = [];
  try {
    const chats = botConn?.chats || {};
    for (const [jid, chat] of Object.entries(chats)) {
      if (!jid.includes('@s.whatsapp.net') && !jid.includes('@g.us')) continue;
      let lastMsg = '';
      let lastTs = 0;
      if (chat && chat.messages) {
        const msgs = Object.values(chat.messages);
        if (msgs.length) {
          const last = msgs[msgs.length - 1];
          lastMsg = last?.message?.conversation || last?.message?.extendedTextMessage?.text || '';
          lastTs = Number(last?.messageTimestamp || 0);
        }
      }
      allChats.push({
        jid,
        name: chat?.name || chat?.subject || jid.split('@')[0],
        lastMessage: String(lastMsg).substring(0, 40),
        lastTs,
        lastTime: lastTs ? new Date(lastTs * 1000).toLocaleString('ar-EG') : '',
        isGroup: jid.includes('@g.us'),
      });
    }
  } catch (e) {}
  allChats.sort((a, b) => b.lastTs - a.lastTs);
  return allChats;
}

let handler = async (m, { conn, text, command, usedPrefix }) => {
  try {
    if (command === 'البوتات' || command === 'bots') {
      const bots = collectBots(conn);
      global.botSessions[m.sender] = bots.filter(b => !b.main);
      return m.reply(formatList(bots, usedPrefix));
    }

    if (command === 'شاتات' || command === 'chats') {
      const bots = collectBots(conn);
      const subs = bots.filter(b => !b.main);
      global.botSessions[m.sender] = subs;

      const arg = String(text || '').trim();
      if (!arg) return m.reply(LINE + '\n*⌗╏اختار رقم من القائمة الأول: ' + usedPrefix + 'البوتات*\n' + LINE);

      let bot = null;
      if (/^\d{3,}$/.test(arg)) bot = bots.find(b => b.number === arg) || null;
      if (!bot) {
        const i = parseInt(arg);
        if (!isNaN(i)) bot = subs[i] || subs[i - 1] || null;
      }
      if (!bot) return m.reply(LINE + '\n*⌗╏رقم مش موجود في القائمة: ' + arg + '*\n*⌗╏ابعت ' + usedPrefix + 'البوتات وشوف الأرقام*\n' + LINE);

      const botConn = liveConns(conn).find(c => digitsOf(jidOf(c)) === bot.number);
      if (!botConn || !isOpen(botConn)) {
        return m.reply(LINE + '\n*⌗╏' + bot.number + ' مش متصل حاليًا*\n*⌗╏شاتاته مش متاحة لحد ما يرجع يتصل*\n' + LINE);
      }

      const chats = await getChatsForBot(botConn);
      if (!chats.length) {
        return m.reply(LINE + '\n*⌗╏' + bot.number + ' متصل بس مفيش شاتات*\n' + LINE);
      }

      const groups = chats.filter(c => c.isGroup);
      const privates = chats.filter(c => !c.isGroup);
      let out = LINE + '\nشــاتات البوتــات\n*⌗╏' + bot.number + (bot.name ? ' · ' + bot.name : '') + '*\n' +
        '*⌗╏جروبات: ' + groups.length + ' · خاص: ' + privates.length + ' · الإجمالي: ' + chats.length + '*\n' + LINE + '\n';
      for (let i = 0; i < Math.min(chats.length, 20); i++) {
        const c = chats[i];
        out += '*⌗╏' + (i + 1) + '. ' + (c.isGroup ? '🪽 ' : '🪽 ') + c.name.substring(0, 25) + '*\n';
        if (c.lastMessage) out += '*⌗╏' + c.lastMessage + '*\n';
        if (c.lastTime) out += '*⌗╏' + c.lastTime + '*\n';
      }
      return m.reply(out + LINE);
    }
  } catch (e) {
    console.error('[البوتات]', e?.message || e);
    return m.reply(LINE + '\n*⌗╏حصل خطأ وأنا بجيب قائمة البوتات*\n*⌗╏' + String(e?.message || e).slice(0, 120) + '*\n' + LINE);
  }
};

handler.command = ['البوتات', 'bots', 'شاتات', 'chats'];
handler.help = ['البوتات', 'شاتات <رقم>'];
handler.tags = ['owner','section10'];
handler.owner = true;

export default handler;
