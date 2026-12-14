/**
 * pair.js — standalone pairing for one number.
 *
 * Runs as its own process, spawned by the install site. It creates a fresh
 * session under <bot>/jadibts/<number>, asks WhatsApp for a pairing code and
 * prints one machine-readable line for the parent process:
 *
 *   PAIR_RESULT {"ok":true,"code":"ABCD-EFGH"}
 *   PAIR_RESULT {"ok":false,"error":"..."}
 *
 * It never loads index.js, never touches the main session and never needs the
 * WhatsApp bot process to be running.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { normalizePhone, PHONE_ERROR } from '../core/phone.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOT_ROOT = process.env.BOT_ROOT ? path.resolve(process.env.BOT_ROOT) : path.resolve(HERE, '..');
const require = createRequire(path.join(BOT_ROOT, 'package.json'));

const _num = normalizePhone(process.argv[2] || process.env.PAIR_TARGET || '');
const number = _num.number;
const SESSION_DIR = path.join(BOT_ROOT, 'jadibts');
const dir = path.join(SESSION_DIR, number);

function emit(payload, exitCode) {
  process.stdout.write(`PAIR_RESULT ${JSON.stringify(payload)}\n`);
  if (exitCode !== undefined) setTimeout(() => process.exit(exitCode), 120);
}

function fail(error) {
  emit({ ok: false, error: String(error || 'unknown error').slice(0, 300) }, 1);
}

if (!_num.ok) fail(PHONE_ERROR);

process.on('uncaughtException', (e) => fail(e?.message || e));
process.on('unhandledRejection', (e) => fail(e?.message || e));

const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } =
  await import(require.resolve('@whiskeysockets/baileys'));
const pino = require('pino');

fs.mkdirSync(dir, { recursive: true });

const { state, saveCreds } = await useMultiFileAuthState(dir);
const { version } = await fetchLatestBaileysVersion();
const logger = pino({ level: 'silent' });

const sock = makeWASocket({
  version,
  logger,
  printQRInTerminal: false,
  auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
  browser: ['Eren Install', 'Chrome', '1.0.0'],
  syncFullHistory: false,
  generateHighQualityLinkPreview: false,
  markOnlineOnConnect: false,
});

sock.ev.on('creds.update', saveCreds);

let asked = false;
async function ask() {
  if (asked || sock.authState.creds.registered) return;
  asked = true;
  try {
    const raw = await sock.requestPairingCode(number);
    const code = raw.match(/.{1,4}/g)?.join('-') || raw;
    fs.writeFileSync(path.join(dir, 'pair-requested.json'), JSON.stringify({ number, at: new Date().toISOString() }));
    emit({ ok: true, code, number }, undefined);
  } catch (e) {
    asked = false;
    fail(e?.message || e);
  }
}

sock.ev.on('connection.update', (update) => {
  const { connection, qr, lastDisconnect } = update;
  if (qr) ask();
  if (connection === 'open') {
    fs.writeFileSync(path.join(dir, 'session-ready.json'), JSON.stringify({
      number, jid: sock.user?.id || null, at: new Date().toISOString(),
    }));
    setTimeout(() => process.exit(0), 1500);
  }
  if (connection === 'close') {
    const code = lastDisconnect?.error?.output?.statusCode;
    if (code === 401 || code === 403) fail(`whatsapp refused the pairing (${code})`);
  }
});

// The library needs a moment after the handshake before it accepts the request.
setTimeout(() => { ask().catch(() => {}); }, 6000);

// Give the user time to type the code, then release the socket. The session stays
// on disk and the bot picks it up on its next sub-bot sweep.
setTimeout(() => {
  if (sock.authState.creds.registered) {
    fs.writeFileSync(path.join(dir, 'session-ready.json'), JSON.stringify({
      number, jid: sock.user?.id || null, at: new Date().toISOString(),
    }));
    process.exit(0);
  }
  emit({ ok: false, error: 'انتهى الوقت قبل إدخال الكود — اطلب كود جديد' }, 1);
}, 180000);
