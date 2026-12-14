// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./core/eren-follow.js').then((m) => m.followSoon('handler.js')).catch(() => {}) } catch {}
import { deco } from "./core/deco.js";
import { trStore } from './core/autotr.js'
import { smsg } from "./core/simple.js";
import "util";
import { fileURLToPath } from "url";
import path, { join } from "path";
import { unwatchFile, watchFile } from "fs";
import chalk from "chalk";
import "node-fetch";
import ws from "ws";
import * as J from "./core/jid.js";
import { ensureUser, ensureChat, ensureSettings, mergeUsers } from "./core/schema.js";
import { logError } from "./core/errlog.js";
import { ALIASES } from "./core/aliases.js";
import { metaStore, metaEligible, installMetaReply } from "./core/metareply.js";
import { hook as sosoHook } from "./core/soso-compat.js";

// أداة عامة للإضافات: تضمن وجود سجل المستخدم بكل الحقول
global.ensureUser = (jid) => ensureUser(global.db, J.toPn(jid));

// زخرفة بسيطة وجديدة
const startDeco = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
const endDeco   = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

// دالة إنشاء تنسيق جهة الاتصال
function contactQuote(m) {
  const num = J.userOf(m.sender) || '0';
  return {
    key: {
      participants: '0@s.whatsapp.net',
      remoteJid: 'status@broadcast',
      fromMe: false,
      id: 'ᥱꭇᥱᥒ ᑲ᥆𝗍'
    },
    message: {
      contactMessage: {
        displayName: m.pushName || 'Unknown',
        vcard: `BEGIN:VCARD
VERSION:3.0
N:${m.pushName || 'User'};;;;
FN:${m.pushName || 'User'}
item1.TEL;waid=${num}:${num}
item1.X-ABLabel:📞 WhatsApp
ORG:BOT ✓
TITLE:Verified
END:VCARD`
      }
    },
    participant: '0@s.whatsapp.net'
  };
}

const { proto } = (await import("@whiskeysockets/baileys")).default;
const isNumber = x => typeof x === "number" && !isNaN(x);
const delay = ms => isNumber(ms) && new Promise(resolve => setTimeout(function () {
  clearTimeout(this);
  resolve();
}, ms));

export async function handler(chatUpdate) {
  this.msgqueque = this.msgqueque || [];
  this.uptime = this.uptime || Date.now();
  if (!chatUpdate) return;
  this.pushMessage(chatUpdate.messages).catch(e => logError('pushMessage', e));
  let m = chatUpdate.messages[chatUpdate.messages.length - 1];
  if (!m) return;
  if (global.db.data == null) await global.loadDatabase();
  try {
    // تعرّف على LID ↔ الرقم قبل تحليل الرسالة
    await J.resolveIncoming(this, m);
    m = smsg(this, m) || m;
    if (!m) return;

    // قراءة الرسائل اختيارية عبر MARK_MESSAGES_READ=true.
    // هذا سلوك عادي لعلامة القراءة ولا يضمن منع حظر الرقم.
    if (process.env.MARK_MESSAGES_READ !== 'false' && m.key && !m.key.fromMe) {
      this.readMessages([m.key]).catch(() => {});
    }

    // 🛡️ تم تعطيل الحظر - البوت سيرد الآن على جميع الرسائل
    // const mainGroupJid = '120363414293112985@g.us';
    // const mainBotNumber = '201013286673';
    // if (m.chat === mainGroupJid) {
    //   let currentBotNumber = (this.user && this.user.id) ? this.user.id.split(':')[0].split('@')[0] : '';
    //   if (currentBotNumber !== mainBotNumber) {
    //     return;
    //   }
    // }

    m.exp = 0;
    try {
      ensureUser(global.db, m.sender);
      // حساب كان مسجلاً بالـLID ثم عُرف رقمه → ادمج بياناته
      const rawLid = [m.key?.participant, m.key?.remoteJid].map(J.clean).find(J.isLid);
      if (rawLid && rawLid !== m.sender && global.db.data.users[rawLid]) mergeUsers(global.db, rawLid, m.sender);
      // حسابات بيوزر فقط: خزّن اسم العرض من pushName
      const _u = global.db.data.users[m.sender];
      if (_u && m.pushName && (!_u.name || _u.name === '')) _u.name = m.pushName;
      ensureChat(global.db, m.chat);
      ensureSettings(global.db, this.user.jid);
    } catch (e) {
      logError('db-defaults', e);
    }
    if (typeof m.text !== "string") m.text = "";
    // تحويل ضغطات الأزرار والقوائم إلى أوامر (كان ناقص — الأزرار كانت بتتعرض ومفيش حاجة تحصل)
    try {
      const _msg = m.message || {};
      const _nf = _msg.interactiveResponseMessage?.nativeFlowResponseMessage;
      let _btnId = "";
      if (_nf?.paramsJson) {
        try { _btnId = JSON.parse(_nf.paramsJson)?.id || ""; } catch {}
      }
      if (!_btnId) _btnId = _msg.buttonsResponseMessage?.selectedButtonId
        || _msg.templateButtonReplyMessage?.selectedId
        || _msg.listResponseMessage?.singleSelectReply?.selectedRowId
        || "";
      if (_btnId) m.text = String(_btnId);
    } catch {}
    const user = global.db.data.users[m.sender];
    try {
      const actual = user.name || "";
      const nuevo = m.pushName || await this.getName(m.sender);
      if (typeof nuevo === "string" && nuevo.trim() && nuevo !== actual) {
        user.name = nuevo;
      }
    } catch {}
    const chat = global.db.data.chats[m.chat];
    const settings = global.db.data.settings[this.user.jid];
    const ownerNums = [...(global.owner || [])].map(v => String(Array.isArray(v) ? v[0] : v).replace(/[^0-9]/g, "")).filter(Boolean);
    const premNums = [...(global.prems || [])].map(v => String(v).replace(/[^0-9]/g, "")).filter(Boolean);
    const senderNum = J.userOf(await J.resolve(this, m.sender).catch(() => J.toPn(m.sender)));
    const isMeSender = m.fromMe || J.isMe(this, m.sender);
    const ownerLids = [...(global.ownerLid || [])].map(v => J.userOf(String(v))).filter(Boolean);
    const senderRaw = J.userOf(J.clean(m.key?.participant || m.key?.remoteJid || ""));
    const isROwner = ownerNums.includes(senderNum) || ownerNums.some(n => J.sameUser(n + "@s.whatsapp.net", m.sender)) || ownerLids.includes(senderRaw) || ownerLids.includes(senderNum);
    const isOwner = isROwner || isMeSender;
    // shell / eval / file-manager commands: only numbers listed in EXEC_OWNERS (default Johan)
    const execNums = [...(global.execOwners || ownerNums.slice(0, 1))].map(v => String(v).replace(/[^0-9]/g, "")).filter(Boolean);
    const isExecOwner = execNums.includes(senderNum) || execNums.some(n => J.sameUser(n + "@s.whatsapp.net", m.sender)) || ownerLids.includes(senderRaw) && execNums.length > 0 && isROwner;
    const isPrems = isROwner || premNums.includes(senderNum) || user.premium == true;
    const isOwners = isMeSender || ownerNums.includes(senderNum);

    // private-chat rule: DMs are answered only for the owner/developer. Everyone else is ignored silently and is never blocked.
    try {
      if (!m.isGroup && !isOwner && !isOwners && !m.isBaileys && typeof m.chat === "string" && /@(s\.whatsapp\.net|lid)$/.test(m.chat) && process.env.PRIVATE_LOCK !== "off") {
        console.log("[private-lock] ignored non-owner DM", m.sender);
        return;
      }
    } catch (e) { logError("private-lock", e); return; }

    // language is optional: English by default for everyone, no prompt. Users switch with .لغة (see plugins/اللغة.js).
    if (!m.messageStubType) trStore.enterWith({ jid: m.sender })

    if (opts["queque"] && m.text && !(isPrems)) {
      const queque = this.msgqueque, time = 1000 * 5;
      const previousID = queque[queque.length - 1];
      queque.push(m.id || m.key.id);
      setInterval(async function () {
        if (queque.indexOf(previousID) === -1) clearInterval(this);
        await delay(time);
      }, time);
    }

    if (m.isBaileys) return;
    if (m.isGroup && chat?.isBanned && !isOwner) return; // bot banned in this group: only installer/developer
    m.exp += Math.ceil(Math.random() * 10);
    let usedPrefix;
    let groupMetadata = {};
    if (m.isGroup) {
      groupMetadata = (await J.getGroupMeta(this, m.chat)) || {};
    }
    const participants = J.normalizeParticipants(m.isGroup ? groupMetadata.participants : []);
    const userGroup = (m.isGroup ? participants.find((u) => J.sameUser(u.jid || u.id, m.sender) || (u.lid && J.sameUser(u.lid, m.sender))) : {}) || {};
    const botGroup = (m.isGroup ? participants.find((u) => J.isMe(this, u.jid || u.id) || (u.lid && J.isMe(this, u.lid))) : {}) || {};
    const isRAdmin = userGroup?.admin == "superadmin" || false;
    const isAdmin = isRAdmin || userGroup?.admin == "admin" || false;
    const isBotAdmin = botGroup?.admin || false;


    const ___dirname = path.join(path.dirname(fileURLToPath(import.meta.url)), "./plugins");
    // خطافات خام: تعمل لكل رسالة قبل أي فلترة (مضاد البوتات، مضاد المنشن، مضاد الحذف…)
    for (const rawName in global.plugins) {
      const rawPlugin = global.plugins[rawName];
      if (!rawPlugin || rawPlugin.disabled || typeof rawPlugin.raw !== "function") continue;
      try {
        await rawPlugin.raw.call(this, m, { conn: this, participants, groupMetadata, userGroup, botGroup, isROwner, isOwner, isExecOwner, isRAdmin, isAdmin, isBotAdmin, isPrems, chat, user, settings });
      } catch (err) {
        logError(`raw:${rawName}`, err);
      }
    }

    // في الجروبات: البوت الرئيسي بس هو اللي يرد على الأوامر لو موجود في نفس الجروب
    try {
      const mainJid = global.conn?.user?.jid
      const thisJid = this?.user?.jid
      const isMainConn = !mainJid || !thisJid || J.sameUser(mainJid, thisJid)
      if (m.isGroup && !isMainConn && m.text && global.prefix instanceof RegExp && global.prefix.test(m.text)) {
        const mainPresent = participants.some(p => J.sameUser(p.jid || p.id, mainJid) || (p.lid && J.sameUser(p.lid, mainJid)))
        if (mainPresent) {
          console.log('[main-bot-only] sub-bot silent in group', m.chat)
          return
        }
      }
    } catch (e) { logError('main-bot-only', e) }
    for (const name in global.plugins) {
      const plugin = global.plugins[name];
      if (!plugin) continue;
      if (plugin.disabled) continue;
      const __filename = join(___dirname, name);
      if (typeof plugin.all === "function") {
        try {
          await plugin.all.call(this, m, {
            chatUpdate,
            __dirname: ___dirname,
            __filename,
            user,
            chat,
            settings
          });
        } catch (err) {
          logError(`all:${name}`, err);
        }
      }
      if (!opts["restrict"])
        if (plugin.tags && plugin.tags.includes("admin")) {
          continue;
        }
      const strRegex = (str) => str.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
      const pluginPrefix = plugin.customPrefix || this.prefix || global.prefix;
      const match = (pluginPrefix instanceof RegExp ?
        [[pluginPrefix.exec(m.text), pluginPrefix]] :
        Array.isArray(pluginPrefix) ?
          pluginPrefix.map(prefix => {
            const regex = prefix instanceof RegExp ?
              prefix : new RegExp(strRegex(prefix));
            return [regex.exec(m.text), regex];
          }) : typeof pluginPrefix === "string" ?
            [[new RegExp(strRegex(pluginPrefix)).exec(m.text), new RegExp(strRegex(pluginPrefix))]] :
            [[[], new RegExp]]).find(prefix => prefix[1]);
      if (typeof plugin.before === "function") {
        let _stop = false;
        try {
          _stop = await plugin.before.call(this, m, {
            match,
            conn: this,
            participants,
            groupMetadata,
            userGroup,
            botGroup,
            isROwner,
          isExecOwner,
            isOwner,
            isRAdmin,
            isAdmin,
            isBotAdmin,
            isPrems,
            chatUpdate,
            __dirname: ___dirname,
            __filename,
            user,
            chat,
            settings
          });
        } catch (e) {
          logError(`before:${name}`, e);
        }
        if (_stop) {
          continue;
        }
      }
      if (typeof plugin !== "function") {
        continue;
      }
      if ((usedPrefix = (match[0] || "")[0])) {
        const noPrefix = m.text.replace(usedPrefix, "");
        let [command, ...args] = noPrefix.trim().split(" ").filter(v => v);
        args = args || [];
        let _args = noPrefix.trim().split(" ").slice(1);
        let text = _args.join(" ");
        command = (command || "").toLowerCase();
        { const al = ALIASES[command]; if (al) { command = al.to; if (al.args) { args = [...al.args, ...args]; _args = [...al.args, ..._args]; text = _args.join(" ") } } }
        const fail = plugin.fail || global.dfail;
        const isAccept = plugin.command instanceof RegExp ?
          plugin.command.test(command) :
          Array.isArray(plugin.command) ?
            plugin.command.some(cmd => cmd instanceof RegExp ?
              cmd.test(command) : cmd === command) :
            typeof plugin.command === "string" ?
              plugin.command === command : false;
        global.comando = command;

        if (!isOwners && settings.self) return;
        if ((m.id.startsWith("NJX-") || (m.id.startsWith("BAE5") && m.id.length === 16) || (m.id.startsWith("B24E") && m.id.length === 20))) return;

        if (chat.primaryBot && chat.primaryBot !== this.user.jid) {
          const primaryBotConn = (global.conns || []).find(c => c?.user?.jid === chat.primaryBot && c.ws?.socket && c.ws.socket.readyState !== ws.CLOSED);
          const primaryBotInGroup = !m.isGroup ? false : J.normalizeParticipants(((await J.getGroupMeta(this, m.chat)) || {}).participants).some(p => J.sameUser(p.jid || p.id, chat.primaryBot));
          if ((primaryBotConn && primaryBotInGroup) || chat.primaryBot === global.conn?.user?.jid) {
            return;
          } else {
            chat.primaryBot = null;
          }
        }

        if (!isAccept) continue;
        m.plugin = name;
        if (isAccept) { user.commands = (Number(user.commands) || 0) + 1; }
        if (chat) {
          const botId = this.user.jid;
          const primaryBotId = chat.primaryBot;
          
          // 🛑 [تعديل صامت]: البوت يسكت تماماً إذا كان الشات مكتوم ولا يرسل رسائل معطلة
          if (name !== "group-banchat.js" && chat?.isBanned && !isOwner) {
            if (!primaryBotId || primaryBotId === botId) {
              return; 
            }
          }
          if (m.text && user.banned && !isROwner) {
            const mensaje = `*⌗╏ᥡ᥆ᥙ ᥲꭇᥱ ᑲᥲᥒᥒᥱժ 𝖿ꭇ᥆m ᥙ᥉𝗂ᥒ𝗀 𝗍һ𝗂𐑈 ᑲ᥆𝗍.*\n*⌗╏ꭇᥱᥲ᥉᥆ᥒ : ${user.bannedReason}*`;
            if (!primaryBotId || primaryBotId === botId) {
              m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${mensaje}\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
              return;
            }
          }
        }
        if (!isOwners && !m.chat.endsWith('g.us') && !/code|p|ping|qr|estado|status|infobot|botinfo|report|reportar|invite|join|logout|suggest|help|menu/gim.test(m.text)) return;
        const adminMode = chat.modoadmin || false;
        const wa = plugin.botAdmin || plugin.admin || plugin.group || plugin || noPrefix || pluginPrefix || m.text.slice(0, 1) === pluginPrefix || plugin.command;
        if (adminMode && !isOwner && m.isGroup && !isAdmin && wa) return;
        if (plugin.execOwner && !isExecOwner) {
          fail("rowner", m, this);
          continue;
        }
        if (plugin.rowner && plugin.owner && !(isROwner || isOwner)) {
          fail("owner", m, this);
          continue;
        }
        if (plugin.rowner && !isROwner) {
          fail("rowner", m, this);
          continue;
        }
        if (plugin.owner && !isOwner) {
          fail("owner", m, this);
          continue;
        }
        if (plugin.premium && !isPrems) {
          fail("premium", m, this);
          continue;
        }
        if (plugin.group && !m.isGroup) {
          fail("group", m, this);
          continue;
        } else if (plugin.botAdmin && !isBotAdmin) {
          fail("botAdmin", m, this);
          continue;
        } else if (plugin.admin && !isAdmin) {
          fail("admin", m, this);
          continue;
        }
        if (plugin.private && m.isGroup) {
          fail("private", m, this);
          continue;
        }
        m.isCommand = true;
        m.exp += plugin.exp ? parseInt(plugin.exp) : 10;
        let extra = {
          match,
          usedPrefix,
          noPrefix,
          _args,
          args,
          command,
          text,
          conn: this,
          participants,
          groupMetadata,
          userGroup,
          botGroup,
          isROwner,
          isOwner,
          isRAdmin,
          isAdmin,
          isBotAdmin,
          isPrems,
          chatUpdate,
          __dirname: ___dirname,
          __filename,
          user,
          chat,
          settings
        };
        try {
          sosoHook(this, m);
          installMetaReply(this);
          const __t0 = Date.now();
          try {
            await metaStore.run({ m, plugin, enabled: metaEligible(plugin) && !m.isBaileys, used: false, usedPrefix, command, text }, () => plugin.call(this, m, extra));
          } finally {
            const __ts = Number(m.messageTimestamp?.low ?? m.messageTimestamp ?? 0);
            console.log(`[timing] ${command} recv_lag=${__ts ? Math.max(0, __t0 - __ts * 1000) : "?"}ms exec=${Date.now() - __t0}ms`);
          }
        } catch (err) {
          m.error = err;
          logError(`plugin:${name}`, err);
          try {
            if (typeof err === "string" && err.trim()) {
              await this.reply(m.chat, deco(err), m);
            } else {
              const __detail = String((err && err.message) || err || '').split('\n')[0].slice(0, 140);
              await this.reply(m.chat, `${startDeco}\n*⌗╏الأمر .${command} فشل*\n> *⌗╏${__detail || 'خطأ غير معروف'}*\n${endDeco}`, m);
            }
          } catch (e2) { logError('plugin-error-reply', e2); }
        } finally {
          if (typeof plugin.after === "function") {
            try {
              await plugin.after.call(this, m, extra);
            } catch (err) {
              logError(`after:${name}`, err);
            }
          }
        }
      }
    }
  } catch (err) {
    logError('handler', err);
  } finally {
    if (opts["queque"] && m.text) {
      const quequeIndex = this.msgqueque.indexOf(m.id || m.key.id);
      if (quequeIndex !== -1) this.msgqueque.splice(quequeIndex, 1);
    }
    let user;
    try {
      if (m && m.sender && (user = global.db.data.users[m.sender])) {
        user.exp = (Number(user.exp) || 0) + (Number(m.exp) || 0);
      }
    } catch (e) { logError('exp', e); }
    try {
      if (!opts["noprint"]) await (await import("./core/print.js")).default(m, this);
    } catch (err) {
      logError('print', err);
    }
  }
}

global.dfail = (type, m, conn) => {
  const fkontak = contactQuote(m);
  const msg = {
    rowner: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏᥆ᥕᥒᥱꭇ ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    owner: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏᥆ᥕᥒᥱꭇ ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏ժᥱ᥎ᥱᥣ᥆ρᥱꭇ ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    mods: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏m᥆ժᥱꭇᥲ𝗍᥆ꭇ𐑈 ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏𝖿᥆ꭇ ᥲժm𝗂ᥒ𐑈 ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    premium: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ρꭇᥱm𝗂ᥙm ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏𝖿᥆ꭇ ρꭇᥱm𝗂ᥙm ᥙ᥉ᥱꭇ𐑈 ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    group: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏𝗀ꭇ᥆ᥙρ𐑈 ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏𝗂ᥒ᥉𝗂ժᥱ 𝗀ꭇ᥆ᥙρ𐑈 ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    private: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ρꭇ𝗂᥎ᥲ𝗍ᥱ ᥴһᥲ𝗍 ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏𝗂ᥒ ρꭇ𝗂᥎ᥲ𝗍ᥱ ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    admin: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏𝗀ꭇ᥆ᥙρ ᥲժm𝗂ᥒ𐑈 ᥆ᥒᥣᥡ ๋𝆺 ๋•*\n*⌗╏𝖿᥆ꭇ 𝗀ꭇ᥆ᥙρ ᥲժm𝗂ᥒ𐑈 ᥆ᥒᥣᥡ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    botAdmin: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏mᥲƙᥱ 𝗍һᥱ ᑲ᥆𝗍 ᥲժm𝗂ᥒ ๋𝆺 ๋•*\n*⌗╏𝗍һᥱ ᑲ᥆𝗍 mᥙ᥉𝗍 ᑲᥱ ᥲᥒ ᥲժm𝗂ᥒ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
    restrict: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏𝖿ᥱᥲ𝗍ᥙꭇᥱ ժ𝗂᥉ᥲᑲᥣᥱժ ๋𝆺 ๋•*\n*⌗╏𝗍һᥱ 𝖿ᥱᥲ𝗍ᥙꭇᥱ 𝗂𐑈 ᥴᥙꭇꭇᥱᥒ𝗍ᥣᥡ ժ𝗂᥉ᥲᑲᥣᥱժ ✮*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  }[type];
  if (msg) return conn.reply(m.chat, msg, m, { quoted: fkontak }).then(_ => m.react('✖️')).catch(e => logError('dfail', e));
};

let file = global.__filename(import.meta.url, true);
watchFile(file, async () => {
  unwatchFile(file);
  console.log(chalk.magenta("تم تحديث ملف handler.js"));
  if (global.reloadHandler) console.log(await global.reloadHandler());
});

// أحداث المكالمات: تُمرَّر لكل إضافة تعرّف handler.onCall
export async function callUpdate(calls) {
  for (const name in global.plugins) {
    const plugin = global.plugins[name];
    if (!plugin || plugin.disabled || typeof plugin.onCall !== "function") continue;
    try {
      await plugin.onCall.call(this, calls);
    } catch (err) {
      logError(`onCall:${name}`, err);
    }
  }
}
