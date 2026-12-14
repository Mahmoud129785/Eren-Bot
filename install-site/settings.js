/**
 * settings.js — reads the bot's own configuration files, at request time.
 *
 * The bot name on the site is never stored here and never built in. It is read
 * from the bot's settings file on every request, so renaming the bot in that
 * file changes the site immediately with no rebuild and no second place to edit.
 * Every read is defensive: a missing file, a missing key or a syntax error in
 * the settings file falls back to a safe default instead of breaking the page.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Bot project root: the folder that contains the settings file and index.js. */
export const BOT_ROOT = process.env.BOT_ROOT
  ? path.resolve(process.env.BOT_ROOT)
  : path.resolve(HERE, '..');

export const FALLBACK_NAME = process.env.BOT_NAME_FALLBACK || 'Eren Bot';

const NAMED_CANDIDATES = [
  'eren-settings.js', 'eren_settings.js', 'Eren_Settings.js', 'Eren_Settings.json',
  'Johan_Settings.js', 'johan-settings.js', 'settings.js', 'settings.json',
  'eren-config.js', 'Eren_Config.js', 'Johan_Config.js', 'config.js', 'eren.js',
];

const NAME_KEYS = [
  'botName', 'bot_name', 'BOT_NAME', 'botname', 'botTitle', 'bot_title',
  'BOT_TITLE', 'botDisplayName', 'اسم_البوت', 'اسم البوت', 'name',
];

const TELEGRAM_KEYS = [
  'telegramToken', 'telegram_token', 'TELEGRAM_TOKEN', 'telegramBotToken',
  'tgToken', 'tg_token', 'TG_TOKEN', 'telegramKey', 'botToken', 'BOT_TOKEN',
];

/* ------------------------------------------------------------------ files */

let fileCache = new Map(); // absolute path -> { mtimeMs, size, text }

function readText(file) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    fileCache.delete(file);
    return null;
  }
  if (!stat.isFile() || stat.size > 512 * 1024) return null;
  const hit = fileCache.get(file);
  if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) return hit.text;
  try {
    const text = fs.readFileSync(file, 'utf8');
    fileCache.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, text });
    return text;
  } catch {
    return null;
  }
}

/** Settings files that actually exist, most specific first. */
export function settingsFiles() {
  const found = [];
  const seen = new Set();
  const push = (file) => {
    if (!file || seen.has(file)) return;
    try {
      if (!fs.statSync(file).isFile()) return;
    } catch {
      return;
    }
    seen.add(file);
    found.push(file);
  };

  if (process.env.SETTINGS_FILE) push(path.resolve(BOT_ROOT, process.env.SETTINGS_FILE));
  for (const name of NAMED_CANDIDATES) push(path.join(BOT_ROOT, name));

  // Last resort: anything in the project root that looks like a settings file.
  try {
    const loose = fs
      .readdirSync(BOT_ROOT)
      .filter((f) => /(settings|config)\.(js|json|mjs|cjs)$/i.test(f))
      .sort()
      .map((f) => path.join(BOT_ROOT, f));
    for (const file of loose) push(file);
  } catch {
    /* root not readable — the named candidates are all we have */
  }
  return found;
}

/* ---------------------------------------------------------------- parsing */

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanValue(raw) {
  if (typeof raw !== 'string') return '';
  let v = raw.trim();
  if (!v) return '';
  if (v.length > 120) return '';
  // A name, not a sentence or a path.
  if (/[\\/]{1}[\w.-]+\.\w{2,}$/.test(v)) return '';
  return v;
}

function valueForKey(text, key) {
  const k = escapeRe(key);
  const patterns = [
    // botName: 'X'   |   "botName" = `X`   |   'botName': 'X'
    new RegExp(`(?:^|[^\\w$])['"\`]?${k}['"\`]?\\s*[:=]\\s*(['"\`])((?:\\\\.|(?!\\1)[^\\n]){1,120})\\1`, 'u'),
    // botName = process.env.X || 'Fallback'
    new RegExp(`(?:^|[^\\w$])['"\`]?${k}['"\`]?\\s*[:=][^\\n]{0,80}?(['"\`])([^'"\`\\n]{1,120})\\1`, 'u'),
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const v = cleanValue(m[2].replace(/\\(['"`])/g, '$1'));
      if (v) return v;
    }
  }
  return '';
}

/* ------------------------------------------------------------ bot name */

const DISPLAY_SAFE = /^[\p{Script=Latin}\p{Script=Arabic}\p{N}\p{P}\p{Zs}]+$/u;

/** A name browsers can always draw: plain letters, or the project's own plain name. */
function displayName(name) {
  const plain = String(name || '').normalize('NFKD');
  if (DISPLAY_SAFE.test(plain) && plain.trim()) return plain.trim();
  try {
    const pkg = JSON.parse(readText(path.join(BOT_ROOT, 'package.json')) || '{}');
    const fromDescription = String(pkg.description || '').split(/[—|·]/)[0].trim();
    if (fromDescription && DISPLAY_SAFE.test(fromDescription)) return fromDescription;
    if (pkg.name) return String(pkg.name).replace(/[-_]+/g, ' ').trim();
  } catch { /* fall through */ }
  return FALLBACK_NAME;
}

export function readBotName() {
  for (const file of settingsFiles()) {
    const text = readText(file);
    if (!text) continue;
    for (const key of NAME_KEYS) {
      const v = valueForKey(text, key);
      if (v) return { name: v, display: displayName(v), file, key, fallback: false };
    }
  }
  return { name: FALLBACK_NAME, display: FALLBACK_NAME, file: null, key: null, fallback: true };
}

/* --------------------------------------------------- telegram bot token */

const TOKEN_SHAPE = /\b(\d{7,12}:[A-Za-z0-9_-]{30,})\b/;

export function readTelegramToken() {
  if (process.env.TELEGRAM_TOKEN) {
    return { token: process.env.TELEGRAM_TOKEN.trim(), file: 'env', fallback: false };
  }
  // 1) an explicit key in a settings file
  for (const file of settingsFiles()) {
    const text = readText(file);
    if (!text) continue;
    for (const key of TELEGRAM_KEYS) {
      const v = valueForKey(text, key);
      if (v && TOKEN_SHAPE.test(v)) return { token: v.match(TOKEN_SHAPE)[1], file, fallback: false };
    }
    const m = text.match(TOKEN_SHAPE);
    if (m && /telegram/i.test(text)) return { token: m[1], file, fallback: false };
  }
  // 2) a telegram module anywhere shallow in the project
  const dirs = [BOT_ROOT, path.join(BOT_ROOT, 'core')];
  for (const dir of dirs) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!/telegram/i.test(entry) || !/\.(js|json|mjs|cjs)$/i.test(entry)) continue;
      const text = readText(path.join(dir, entry));
      if (!text) continue;
      const m = text.match(TOKEN_SHAPE);
      if (m) return { token: m[1], file: path.join(dir, entry), fallback: false };
    }
  }
  return { token: null, file: null, fallback: true };
}

export function readTelegramHandle() {
  // The Telegram bot writes its own identity here on startup.
  const selfFile = path.join(HERE, 'data', 'telegram.json');
  const selfText = readText(selfFile);
  if (selfText) {
    try {
      const cfg = JSON.parse(selfText);
      if (cfg.username) return cfg.username;
    } catch { /* fall through */ }
  }
  for (const file of settingsFiles()) {
    const text = readText(file);
    if (!text) continue;
    const m = text.match(/t\.me\/([A-Za-z0-9_]{4,32})/i);
    if (m && /telegram|t\.me/i.test(text)) return m[1];
  }
  return process.env.TELEGRAM_HANDLE || null;
}

/* ------------------------------------------------------------ install port */

const PORT_KEYS = ['installPort', 'install_port', 'INSTALL_PORT', 'sitePort', 'site_port', 'port'];

/** Port the operator asked for in a settings file, or null. */
export function readInstallPort() {
  for (const file of settingsFiles()) {
    const text = readText(file);
    if (!text) continue;
    for (const key of PORT_KEYS) {
      const v = valueForKey(text, key);
      const n = Number(v);
      if (Number.isInteger(n) && n > 0 && n < 65536) return n;
    }
  }
  return null;
}

/* -------------------------------------------------------- install data */

function readJson(relative, fallback) {
  const file = path.join(HERE, relative);
  const text = readText(file);
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

export const readInstallSteps = () => readJson('data/install.json', { steps: [] });
export const readCommands = () => readJson('data/commands.json', { groups: [] });

/* ------------------------------------------------------- bot heartbeat */

/**
 * Is the WhatsApp bot process alive? Read-only and cheap: it scans /proc for a
 * node process whose command line points at the bot's start.js / index.js. Nothing here
 * connects to the socket or waits on it, so a dead bot cannot slow the site.
 */
export function botProcessState() {
  const wantIndex = ['start.js', 'index.js'];
  let best = { state: 'offline', pid: null };
  let entries;
  try {
    entries = fs.readdirSync('/proc');
  } catch {
    return { state: 'unknown', pid: null };
  }
  for (const pid of entries) {
    if (!/^\d+$/.test(pid)) continue;
    let cmd;
    try {
      cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').trim();
    } catch {
      continue;
    }
    if (!cmd.includes('node') || !wantIndex.some((w) => cmd.includes(w))) continue;
    let cwd = '';
    try {
      cwd = fs.readlinkSync(`/proc/${pid}/cwd`);
    } catch {
      cwd = '';
    }
    const flat = `${cmd} ${cwd}`;
    if (!flat.includes(BOT_ROOT) && !flat.includes(path.basename(BOT_ROOT))) continue;
    if (cmd.includes('install-site')) continue;
    return { state: 'online', pid: Number(pid) };
  }
  return best;
}
