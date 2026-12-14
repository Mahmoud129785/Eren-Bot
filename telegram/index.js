/**
 * telegram.js — the install bot. Its own process, its own token, no dependency
 * on the WhatsApp bot or on the site process: it can hand out the install steps
 * and a pairing code while both of them are down.
 *
 * Token, channel and name are read from the bot's settings file. Nothing is
 * hardcoded, so the same code runs on any host.
 */
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BOT_ROOT, readBotName, readInstallSteps, readCommands, botProcessState } from '../install-site/settings.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, 'data');
const SESSION_DIR = path.join(BOT_ROOT, 'jadibts');
const STARTED = Date.now();

/* ------------------------------------------------------------------ config */

function readCfg() {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(DATA, 'telegram.json'), 'utf8')); } catch {}
  const token = process.env.TELEGRAM_TOKEN || cfg.token;
  const rawChannel = cfg.channel || process.env.TELEGRAM_CHANNEL || '';
  const channel = normalizeChannel(rawChannel);
  const forceSub = cfg.forceSub !== false && Boolean(channel);
  return {
    token,
    channel,
    channelLink: channel ? (channel.startsWith('@') ? `https://t.me/${channel.slice(1)}` : cfg.channelLink || rawChannel) : null,
    forceSub,
    siteUrl: cfg.siteUrl || process.env.PUBLIC_URL || null,
  };
}

function normalizeChannel(value) {
  if (!value) return null;
  let v = String(value).trim();
  if (/^-?\d+$/.test(v)) return v;            // numeric chat id works for private channels
  v = v.replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  return v ? `@${v}` : null;
}

/* --------------------------------------------------------------- telegram */

function api(method, payload, token) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload || {});
    const req = https.request({
      hostname: 'api.telegram.org',
      path: `/bot${token}/${method}`,
      method: 'POST',
      family: 4,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
      timeout: 45000,
    }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        let json = {};
        try { json = JSON.parse(raw); } catch { return reject(new Error('bad response')); }
        if (!json.ok) return reject(Object.assign(new Error(json.description || 'telegram error'), { code: json.error_code, body: json }));
        resolve(json.result);
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.write(body);
    req.end();
  });
}

/* ------------------------------------------------------------ sub gate */

const memberCache = new Map(); // userId -> {ok, at}
const CACHE_MS = 3 * 60 * 1000;

async function isMember(userId, cfg, token) {
  if (!cfg.forceSub) return true;
  const hit = memberCache.get(userId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.ok;
  try {
    const member = await api('getChatMember', { chat_id: cfg.channel, user_id: userId }, token);
    const ok = ['creator', 'administrator', 'member'].includes(member.status);
    memberCache.set(userId, { ok, at: Date.now() });
    return ok;
  } catch (e) {
    // If the bot cannot inspect the channel, do not lock users out silently.
    if (e.code === 400 || e.code === 403) {
      console.error('[tg] channel check failed:', e.message, '- is the bot an admin in', cfg.channel, '?');
      memberCache.set(userId, { ok: true, at: Date.now() });
      return true;
    }
    return true;
  }
}

/* ------------------------------------------------------------------ text */

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function line(char = '─', n = 26) { return char.repeat(n); }

function welcome(name) {
  return [
    `<b>${esc(name)}</b>`,
    line(),
    'بوت واتساب كامل للجروبات والقنوات — بيتنصب على رقمك وبيشتغل على سيرفرك.',
    '',
    'التنصيب بسيط: تديني رقمك، أرجّعلك كود من ٨ حروف، تكتبه في واتساب، وخلصت.',
    '',
    'اختار من الأزرار تحت.',
  ].join('\n');
}

function helpText(name, cfg) {
  const rows = [
    `<b>${esc(name)} — الأوامر</b>`,
    line(),
    '/start — البداية',
    '/install — تنصيب رقم جديد (كود اقتران)',
    '/status — حالة الموقع والبوت والجلسات',
    '/commands — أقسام أوامر البوت',
    '/site — رابط موقع التنصيب',
    '/help — الرسالة دي',
  ];
  if (cfg.siteUrl) rows.push('', `الموقع: ${cfg.siteUrl}`);
  return rows.join('\n');
}

function gateText(cfg) {
  return [
    '<b>اشترك الأول</b>',
    line(),
    'قبل ما أرد عليك لازم تكون مشترك في القناة.',
    cfg.channelLink ? `القناة: ${cfg.channelLink}` : '',
    '',
    'اشترك وبعدها اضغط "تحققت" أو ابعت /start تاني.',
  ].filter(Boolean).join('\n');
}

function keyboard(cfg) {
  const rows = [];
  if (cfg.channelLink) rows.push([{ text: 'القناة', url: cfg.channelLink }]);
  rows.push([{ text: 'تحققت', callback_data: 'check' }]);
  return { inline_keyboard: rows };
}

function mainKeyboard(cfg) {
  const rows = [[{ text: 'تنصيب رقم', callback_data: 'install' }]];
  if (cfg.siteUrl) rows.push([{ text: 'موقع التنصيب', url: cfg.siteUrl }]);
  rows.push([{ text: 'الحالة', callback_data: 'status' }, { text: 'الأوامر', callback_data: 'commands' }]);
  return { inline_keyboard: rows };
}

/* ------------------------------------------------------------- pairing */

const pending = new Map(); // userId -> {number, at}
const active = new Map(); // number -> child

function startPairing(number) {
  return new Promise((resolve) => {
    if (active.has(number)) return resolve({ ok: false, error: 'فيه طلب جاري لنفس الرقم' });
    if (fs.existsSync(path.join(SESSION_DIR, number, 'creds.json'))) {
      return resolve({ ok: false, error: 'الرقم ده متنصب بالفعل' });
    }
    const child = spawn(process.execPath, [path.join(HERE, '../install-site/pair.js'), number], {
      cwd: BOT_ROOT,
      env: { ...process.env, PAIR_TARGET: number },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    active.set(number, child);
    let buf = '';
    let settled = false;
    const done = (payload) => {
      if (settled) return;
      settled = true;
      active.delete(number);
      clearTimeout(timer);
      try { child.kill('SIGTERM'); } catch {}
      resolve(payload);
    };
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      for (const l of buf.split('\n')) {
        if (!l.startsWith('PAIR_RESULT ')) continue;
        try { done(JSON.parse(l.slice(12))); } catch {}
      }
    });
    child.stderr.on('data', (c) => { const t = c.toString().trim(); if (t) console.error('[tg-pair]', t.slice(0, 300)); });
    child.on('exit', (code) => done({ ok: false, error: `pairer exited ${code}` }));
    const timer = setTimeout(() => done({ ok: false, error: 'timeout' }), 75000);
  });
}

/* -------------------------------------------------------------- handlers */

async function send(token, chatId, text, extra) {
  return api('sendMessage', {
    chat_id: chatId, text, parse_mode: 'HTML',
    disable_web_page_preview: true, ...(extra || {}),
  }, token);
}

async function onMessage(msg, cfg, token) {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const text = (msg.text || '').trim();
  const name = readBotName().name;

  if (!(await isMember(userId, cfg, token))) {
    return send(token, chatId, gateText(cfg), { reply_markup: keyboard(cfg) });
  }

  if (text.startsWith('/')) {
    const cmd = text.split(/\s+/)[0].replace(/@[\w_]+$/, '').toLowerCase();
    switch (cmd) {
      case '/start':
        return send(token, chatId, welcome(name), { reply_markup: mainKeyboard(cfg) });
      case '/help':
        return send(token, chatId, helpText(name, cfg));
      case '/site':
        return send(token, chatId, cfg.siteUrl ? `موقع التنصيب:\n${cfg.siteUrl}` : 'الموقع مش متسجل في الإعدادات لسه.');
      case '/install':
        pending.set(userId, { at: Date.now() });
        return send(token, chatId, [
          '<b>تنصيب رقم جديد</b>', line(),
          'ابعت رقم واتساب بصيغة دولية، أرقام بس، بدون +.',
          'مثال: <code>201064519768</code>',
        ].join('\n'));
      case '/status': {
        const bot = botProcessState();
        const s = countSessions();
        return send(token, chatId, [
          '<b>الحالة</b>', line(),
          `بوت واتساب: ${bot.state === 'online' ? 'متصل' : 'مش متصل'}`,
          `الموقع: ${cfg.siteUrl || 'غير مسجل'}`,
          `جلسات جاهزة: ${s.ready}`,
          `مدة التشغيل: ${Math.round((Date.now() - STARTED) / 60000)} دقيقة`,
        ].join('\n'));
      }
      case '/commands': {
        const data = readCommands();
        if (!data.groups || !data.groups.length) return send(token, chatId, 'قايمة الأوامر مش متسجلة لسه.');
        const body = data.groups.slice(0, 12).map((g) => {
          const list = (g.commands || []).slice(0, 10).join(' · ');
          return `<b>${esc(g.name)}</b>\n${esc(list)}`;
        }).join('\n\n');
        return send(token, chatId, `<b>أقسام الأوامر</b>\n${line()}\n${body}`);
      }
      default:
        return send(token, chatId, 'مش فاهم الأمر ده. ابعت /help.', { reply_markup: mainKeyboard(cfg) });
    }
  }

  // a bare number = a pending install
  const digits = text.replace(/\D/g, '');
  if (pending.has(userId) || (digits.length >= 8 && digits.length <= 15 && !/[a-z]/i.test(text))) {
    if (digits.length < 8 || digits.length > 15) {
      return send(token, chatId, 'الرقم مش مظبوط. اكتبه دولي، أرقام بس. مثال: 201064519768');
    }
    pending.delete(userId);
    await send(token, chatId, 'بجهز الكود...');
    const result = await startPairing(digits);
    if (!result.ok) {
      return send(token, chatId, `ماحصلش: ${esc(result.error || 'خطأ')}\nابعت الرقم تاني أو جرب بعد شوية.`);
    }
    return send(token, chatId, [
      '<b>الكود جاهز</b>', line(),
      `<code>${esc(result.code)}</code>`,
      '',
      'افتح واتساب ← الإعدادات ← الأجهزة المرتبطة ← الربط برقم الهاتف',
      'واكتب الكود. الجلسة بتتحفظ على السيرفر وبتشتغل مع البوت.',
    ].join('\n'));
  }

  return send(token, chatId, 'ابعت /start للبداية.');
}

async function onCallback(q, cfg, token) {
  const chatId = q.message?.chat?.id;
  const userId = q.from.id;
  const data = q.data || '';
  await api('answerCallbackQuery', { callback_query_id: q.id }, token).catch(() => {});
  if (!(await isMember(userId, cfg, token))) {
    return send(token, chatId, gateText(cfg), { reply_markup: keyboard(cfg) });
  }
  if (data === 'check') return send(token, chatId, 'تمام، مشترك. اختار من تحت.', { reply_markup: mainKeyboard(cfg) });
  if (data === 'install') {
    pending.set(userId, { at: Date.now() });
    return send(token, chatId, 'ابعت رقم واتساب بصيغة دولية، أرقام بس، بدون +.\nمثال: <code>201064519768</code>');
  }
  if (data === 'status') {
    const bot = botProcessState();
    const s = countSessions();
    return send(token, chatId, `بوت واتساب: ${bot.state === 'online' ? 'متصل' : 'مش متصل'}\nجلسات جاهزة: ${s.ready}`);
  }
  if (data === 'commands') {
    const d = readCommands();
    const body = (d.groups || []).slice(0, 8).map((g) => `<b>${esc(g.name)}</b>\n${esc((g.commands || []).slice(0, 10).join(' · '))}`).join('\n\n');
    return send(token, chatId, body || 'مفيش أوامر متسجلة.');
  }
  return send(token, chatId, welcome(readBotName().name), { reply_markup: mainKeyboard(cfg) });
}

function countSessions() {
  try {
    const dirs = fs.readdirSync(SESSION_DIR);
    let ready = 0;
    for (const d of dirs) if (fs.existsSync(path.join(SESSION_DIR, d, 'creds.json'))) ready += 1;
    return { ready, total: dirs.length };
  } catch { return { ready: 0, total: 0 }; }
}

/* ------------------------------------------------------------------ loop */

async function main() {
  const cfg = readCfg();
  if (!cfg.token) {
    console.error('[tg] no token. Set TELEGRAM_TOKEN or telegram/data/telegram.json.');
    process.exit(1);
  }
  let me = null;
  for (let attempt = 1; !me; attempt += 1) {
    try {
      me = await api('getMe', {}, cfg.token);
    } catch (e) {
      if (e.code === 401) { console.error('[tg] token rejected by Telegram'); process.exit(1); }
      console.error(`[tg] getMe attempt ${attempt} failed: ${e.message}`);
      if (attempt >= 12) process.exit(1);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  console.log(`[tg] ${me.username ? '@' + me.username : me.first_name} polling as ${me.id}`);
  console.log(`[tg] channel gate: ${cfg.forceSub ? cfg.channel : 'off'}`);
  try {
    fs.writeFileSync(path.join(DATA, 'telegram.json'), JSON.stringify({
      ...JSON.parse(fs.existsSync(path.join(DATA, 'telegram.json')) ? fs.readFileSync(path.join(DATA, 'telegram.json'), 'utf8') : '{}'),
      username: me.username || null, botId: me.id, channel: cfg.channel,
    }, null, 2));
  } catch {}

  let offset = 0;
  let backoff = 2000;
  for (;;) {
    try {
      const updates = await api('getUpdates', { offset, timeout: 30, allowed_updates: ['message', 'callback_query'] }, cfg.token);
      backoff = 2000;
      for (const u of updates) {
        offset = u.update_id + 1;
        try {
          if (u.message) await onMessage(u.message, cfg, cfg.token);
          else if (u.callback_query) await onCallback(u.callback_query, cfg, cfg.token);
        } catch (e) {
          console.error('[tg] handler:', e?.message || e);
        }
      }
    } catch (e) {
      if (e.code === 401) { console.error('[tg] token rejected by Telegram'); process.exit(1); }
      if (e.code === 409) console.error('[tg] another process is polling this token');
      await new Promise((r) => setTimeout(r, backoff));
      backoff = Math.min(backoff * 2, 60000);
    }
  }
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
main().catch((e) => { console.error('[tg] fatal:', e?.message || e); process.exit(1); });
