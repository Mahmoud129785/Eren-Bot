/**
 * Eren install site — zero-dependency HTTP server.
 *
 * Binds 0.0.0.0 on a port taken from PORT / INSTALL_PORT / SITE_PORT / settings,
 * falls back to the first free port when none is given, walks forward if the
 * chosen one is busy, and prints the address it actually bound. It never assumes
 * a hostname and never talks to the WhatsApp socket, so it keeps serving when
 * the bot is down.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { normalizePhone, PHONE_ERROR } from '../core/phone.js';
import { fileURLToPath } from 'node:url';
import {
  BOT_ROOT, readBotName, readCommands, readInstallSteps, botProcessState, readTelegramHandle,
  readInstallPort,
} from './settings.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(HERE, 'public');
const DATA = path.join(HERE, 'data');
const TG_ROOT = path.resolve(HERE, '../telegram');
const TG_CONFIG = path.join(TG_ROOT, 'data', 'telegram.json');
const SESSION_DIR = path.join(BOT_ROOT, 'jadibts');
const STARTED = Date.now();

/* Port: PORT -> INSTALL_PORT -> SITE_PORT -> settings file -> first free port
 * from 3500 up. Nothing here assumes a particular number: whatever the host
 * hands us (or the first port that is actually free) is what we bind. */
const PORT_ENV_KEYS = ['PORT', 'INSTALL_PORT', 'SITE_PORT'];
const PUBLIC_URL_KEYS = [
  'PUBLIC_URL', 'SITE_URL', 'BASE_URL', 'RENDER_EXTERNAL_URL',
  'RAILWAY_PUBLIC_DOMAIN', 'VERCEL_URL',
];
const AUTO_PORT_START = 3500;
const HOST = process.env.HOST || '0.0.0.0';
const PORT_TRIES = 20;

function validPort(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : null;
}

function resolvePort() {
  for (const key of PORT_ENV_KEYS) {
    const port = validPort(process.env[key]);
    if (port) return { port, from: key };
  }
  let fromSettings = null;
  try { fromSettings = validPort(readInstallPort()); } catch { fromSettings = null; }
  if (fromSettings) return { port: fromSettings, from: 'settings' };
  return { port: AUTO_PORT_START, from: 'auto (first free port)' };
}

/** A public URL the host itself provides (PaaS, tunnel, reverse proxy). */
function hostPublicUrl() {
  const raw = (key) => String(process.env[key] || '').trim().replace(/\/+$/, '');
  const withScheme = (v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`);
  for (const key of PUBLIC_URL_KEYS) {
    const v = raw(key);
    if (v) return withScheme(v);
  }
  const fly = raw('FLY_APP_NAME');
  if (fly) return `https://${fly}.fly.dev`;
  const heroku = raw('HEROKU_APP_NAME');
  if (heroku) return `https://${heroku}.herokuapp.com`;
  return null;
}

/* ------------------------------------------------------------------ utils */

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8',
};

function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  const payload = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    'content-type': type,
    'content-length': Buffer.byteLength(payload),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'cache-control': 'no-store',
    ...extra,
  });
  res.end(payload);
}

function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    }
  }
  return out;
}

/* ------------------------------------------------------------ bot presence */

function processRunning(match) {
  let entries;
  try { entries = fs.readdirSync('/proc'); } catch { return null; }
  for (const pid of entries) {
    if (!/^\d+$/.test(pid)) continue;
    let cmd;
    try { cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').trim(); } catch { continue; }
    if (!cmd.includes('node')) continue;
    if (match(cmd)) return Number(pid);
  }
  return null;
}

function telegramState() {
  const pid = processRunning((c) => c.includes(path.join(TG_ROOT, 'index.js')) || c.includes('telegram/index.js'));
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(TG_CONFIG, 'utf8')); } catch {}
  const handle = process.env.TELEGRAM_HANDLE || cfg.username || readTelegramHandle();
  return { state: pid ? 'online' : 'offline', pid, handle };
}

function sessionCount() {
  try {
    const dirs = fs.readdirSync(SESSION_DIR);
    let ready = 0;
    for (const d of dirs) {
      if (fs.existsSync(path.join(SESSION_DIR, d, 'creds.json'))) ready += 1;
    }
    return { ready, total: dirs.length };
  } catch {
    return { ready: 0, total: 0 };
  }
}

function statusPayload() {
  const name = readBotName();
  const bot = botProcessState();
  return {
    ok: true,
    name,
    port: global.__erenPort || null,
    uptime_h: Math.round(((Date.now() - STARTED) / 3600000) * 10) / 10,
    bot: { state: bot.state, pid: bot.pid },
    telegram: telegramState(),
    sessions: sessionCount(),
    bot_root: BOT_ROOT,
  };
}

/* -------------------------------------------------------------- pair queue */

const RATE = new Map(); // ip -> timestamps[]
const ACTIVE = new Map(); // number -> { startedAt, child }

function rateLimited(ip) {
  const now = Date.now();
  const list = (RATE.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  RATE.set(ip, list);
  return list.length > 5;
}

function startPairing(number) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(HERE, 'pair.js'), number], {
      cwd: BOT_ROOT,
      env: { ...process.env, PAIR_TARGET: number },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    ACTIVE.set(number, { startedAt: Date.now(), child });

    let out = '';
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      ACTIVE.delete(number);
      clearTimeout(killTimer);
      try { child.kill('SIGTERM'); } catch {}
      resolve(result);
    };

    child.stdout.on('data', (chunk) => {
      out += chunk.toString();
      for (const line of out.split('\n')) {
        if (!line.startsWith('PAIR_RESULT ')) continue;
        try {
          const payload = JSON.parse(line.slice('PAIR_RESULT '.length));
          finish(payload);
        } catch { /* partial line, wait for more */ }
      }
    });
    child.stderr.on('data', (chunk) => {
      const text = chunk.toString().trim();
      if (text) console.error('[pair]', text.slice(0, 400));
    });
    child.on('exit', (code) => finish({ ok: false, error: `pairer exited ${code}` }));

    const killTimer = setTimeout(() => finish({ ok: false, error: 'timeout' }), 75000);
  });
}

/* ------------------------------------------------------------------ routes */

// IP العام للسيرفر اللي الموقع شغال عليه — عشان الريكورد يشاور على الهوست ده مش على سيرفر المطوّر
let PUBLIC_IP_CACHE = { at: 0, ip: '' };
async function publicIp() {
  if (PUBLIC_IP_CACHE.ip && Date.now() - PUBLIC_IP_CACHE.at < 10 * 60 * 1000) return PUBLIC_IP_CACHE.ip;
  const sources = ['https://api.ipify.org?format=json', 'https://ifconfig.co/json'];
  for (const url of sources) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const txt = await r.text();
      let ip = '';
      try { const j = JSON.parse(txt); ip = j.ip || j.address || ''; } catch { ip = txt.trim(); }
      ip = String(ip).replace(/^::ffff:/, '').trim();
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) { PUBLIC_IP_CACHE = { at: Date.now(), ip }; return ip; }
    } catch {}
  }
  return '';
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (req.method === 'GET' && (p === '/' || p === '/index.html')) {
    let html;
    try {
      html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
    } catch {
      return send(res, 500, 'index.html missing', 'text/plain; charset=utf-8');
    }
    const raw = readBotName(); // read on every request, never cached in the page
    // The settings name can carry styled Unicode letters that browsers cannot draw;
    // display falls back to the project's own plain name in that case.
    const name = raw.display || raw.name;
    const initial = (name || 'E').trim().charAt(0);
    // The bot name can carry glyphs from scripts the base fonts do not cover.
    // Ask Google for a subset containing exactly those characters.
    const glyphFonts = /[^\u0000-\u024F\u0600-\u06FF\s]/.test(name)
      ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tai+Le&family=Noto+Sans+New+Tai+Lue&family=Noto+Sans+Canadian+Aboriginal&family=Noto+Sans+Math&family=Noto+Sans&text=' +
        encodeURIComponent(name) + '&display=swap">'
      : '';
    html = html
      .replaceAll('{{BOT_NAME}}', escapeHtml(name))
      .replaceAll('{{BOT_INITIAL}}', escapeHtml(initial))
      .replaceAll('{{YEAR}}', String(new Date().getFullYear()))
      .replaceAll('{{GLYPH_FONTS}}', glyphFonts);
    return send(res, 200, html, TYPES['.html'], { 'cache-control': 'no-cache' });
  }

  // فحص بسيط إن العنوان ده بيشغّل الموقع فعلًا: بيرجّع التوكن اللي اتبعتله وبس.
  if (req.method === 'GET' && p === '/__eren-challenge') {
    const token = String(url.searchParams.get('token') || '').slice(0, 64);
    return send(res, 200, { eren: 1, token }, 'application/json; charset=utf-8', {
      'access-control-allow-origin': '*',
    });
  }

  if (req.method === 'GET' && (p === '/api/name')) return send(res, 200, readBotName());
  if (req.method === 'GET' && (p === '/api/status')) return send(res, 200, statusPayload());
  if (req.method === 'GET' && (p === '/api/commands')) return send(res, 200, readCommands());
  if (req.method === 'GET' && (p === '/api/steps')) return send(res, 200, readInstallSteps());

  if (req.method === 'GET' && (p === '/api/telegram')) {
    const file = TG_CONFIG;
    let cfg = {};
    try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
    const handle = process.env.TELEGRAM_HANDLE || cfg.username || readTelegramHandle();
    return send(res, 200, { url: handle ? `https://t.me/${String(handle).replace(/^@/, '')}` : null, handle: handle || null });
  }

  // The operator puts a name in the settings file; the site registers it on its
  // own. No key, no token and no input on the page.
  if (req.method === 'POST' && p === '/api/install') {
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { ok: false, error: 'bad request' }); }
    const _num = normalizePhone(body.number);
    if (!_num.ok) {
      return send(res, 400, { ok: false, error: PHONE_ERROR });
    }
    const number = _num.number;
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (rateLimited(ip)) {
      return send(res, 429, { ok: false, error: 'محاولات كثيرة من نفس الاتصال — جرب بعد عشر دقايق' });
    }
    if (ACTIVE.has(number)) {
      return send(res, 409, { ok: false, error: 'فيه طلب جاري لنفس الرقم، استنى الكود يظهر' });
    }
    if (fs.existsSync(path.join(SESSION_DIR, number, 'creds.json'))) {
      return send(res, 200, { ok: true, already: true, error: 'الرقم ده متنصب بالفعل على السيرفر' });
    }

    const result = await startPairing(number);
    if (!result.ok) {
      return send(res, 502, { ok: false, error: result.error || 'تعذّر توليد الكود' });
    }
    return send(res, 200, { ok: true, code: result.code, number });
  }

  // static files, no traversal
  if (req.method === 'GET') {
    const rel = decodeURIComponent(p).replace(/^\/+/, '');
    const file = path.join(PUBLIC, rel);
    if (file.startsWith(PUBLIC + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file).toLowerCase();
      return send(res, 200, fs.readFileSync(file), TYPES[ext] || 'application/octet-stream', {
        'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      });
    }
  }

  return send(res, 404, { ok: false, error: 'not found' });
}

/* ------------------------------------------------------------------- boot */

function listen(port, tries, from, firstPort = port) {
  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error('[site]', err?.message || err);
      try { send(res, 500, { ok: false, error: 'internal' }); } catch {}
    });
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && tries > 0) {
      console.log(`[site] port ${port} busy, trying ${port + 1}`);
      return listen(port + 1, tries - 1, `${from} +${port + 1 - firstPort}`);
    }
    console.error('[site] failed to bind:', err.message);
    process.exit(1);
  });
  server.listen(port, HOST, () => {
    const bound = server.address().port;
    global.__erenPort = bound;
    const lan = lanAddresses();
    const hostUrl = hostPublicUrl();
    console.log(`[site] ${readBotName().name} install site listening on ${HOST}:${bound} (port from ${from})`);
    console.log(`[site] local   http://127.0.0.1:${bound}`);
    for (const ip of lan) console.log(`[site] network http://${ip}:${bound}`);
    if (hostUrl) console.log(`[site] public  ${hostUrl}`);
    publicIp().then((pip) => {
      const openUrl = hostUrl || (pip ? `http://${pip}:${bound}` : null);
      if (pip) console.log(`[site] internet  http://${pip}:${bound}`);
      if (openUrl) {
        console.log(`[site] افتح العنوان ده من أي متصفح: ${openUrl}  (البورت ${bound} لازم يكون مفتوح أو يكون فيه بروكسي بيوصّل عليه)`);
      } else {
        console.log(`[site] internet  مش قادر أحدد الـIP العام — افتح http://<IP-السيرفر>:${bound}`);
      }
    }).catch(() => {});
    console.log(`[site] port ${bound} · bot root ${BOT_ROOT} · pid ${process.pid}`);
  });
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
const picked = resolvePort();
listen(picked.port, PORT_TRIES, picked.from);
