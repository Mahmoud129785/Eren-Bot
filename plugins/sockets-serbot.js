import { attachAutoReact } from '../core/autoreact.js'
import { useMultiFileAuthState, prepareWAMessageMedia, generateWAMessageFromContent, makeCacheableSignalKeyStore, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import "qrcode";
import NodeCache from "node-cache"
import fs from "fs"
import path from "path"
import pino from 'pino'
import chalk from 'chalk'
import 'util'; 
import * as ws from 'ws'
import '@whiskeysockets/baileys';

;

const { child, spawn, exec } = await import('child_process')
const { CONNECTING } = ws
import { makeWASocket } from '../core/simple.js'
import { fileURLToPath } from 'url'

;
;
;
;
;
;

let rtx = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏تنصيب بــوت فرعـــي*
*⌗╏الخطـــوات*
*⌗╏دوس علــى التلـــات نقــط*
*⌗╏دوس علــى الأجهـــزة المرتبطـــة*
*⌗╏اعمـــل سكـــان للكـــود*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

let rtx2 = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏تنصيب بــوت فرعـــي*
*⌗╏الخطـــوات*
*⌗╏دوس علــى التلـــات نقــط*
*⌗╏دوس علــى الأجهـــزة المرتبطـــة*
*⌗╏اختـــار ربــط جهـــاز بكـــود*
*⌗╏اكتـــب الكـــود*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const freddyJBOptions = {}
const retryMap = new Map()
const maxAttempts = 5
if (global.conns instanceof Array) console.log()
else global.conns = []

let handler = async (m, {conn, args, usedPrefix, command, text}) => {
// إزالة التحقق من المطور - متاح للجميع
if (!global.db.data.settings[conn.user.jid].jadibotmd) return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الامر ده للمالك بس*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
if (conn.user.jid === m.sender) return
let who = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.fromMe ? conn.user.jid : m.sender
let id = `${text ? text.replace(/\D/g, '') : who.split`@`[0]}` 
let pathfreddyJadiBot = path.join('./jadibts/', id)
if (!fs.existsSync(pathfreddyJadiBot)) {
fs.mkdirSync(pathfreddyJadiBot, {recursive: true})
}
// drop any stale, unfinished attempt for this number so a retry never gets stuck
try {
const _prev = (global.conns || []).filter((c) => c?.user && String(c.user.id || "").split(":")[0].split("@")[0] === id)
let _creds = null
try { _creds = JSON.parse(fs.readFileSync(path.join(pathfreddyJadiBot, "creds.json"), "utf8")) } catch {}
if (!_prev.length && !(_creds && _creds.registered)) {
if (freddyJBOptions[id]?.getSock) { try { const _o = freddyJBOptions[id]; _o.cancelled = true; _o.getSock()?.ev?.removeAllListeners(); _o.getSock()?.ws?.close() } catch {} }
fs.rmSync(pathfreddyJadiBot, {recursive: true, force: true})
fs.mkdirSync(pathfreddyJadiBot, {recursive: true})
}
} catch (e) { console.error("[serbot] stale cleanup", e?.message) }
const _opts = {pathfreddyJadiBot, m, conn, args, usedPrefix, command, fromCommand: true}
freddyJBOptions[id] = _opts
freddyJadiBot(_opts, text).catch((e) => console.error("[serbot]", e?.message || e))
}

handler.command = /^(jadibot|serbot|rentbot|تنصيب)$/i

export default handler

export async function freddyJadiBot(options, text) {
let {pathfreddyJadiBot, m, conn, args, usedPrefix, command} = options

if (command === 'تنصيبض') {
    if (!args.includes('تنصيب') && !args.includes('--تنصيب')) {
        args.unshift('--تنصيب');
    }
} else if (command === 'تنصيب') {
    command = 'jadibot';
    if (!args.includes('تنصيب') && !args.includes('--تنصيب')) {
        args.unshift('--تنصيب');
    }
}

const mcode = args[0] && /(--تنصيب|تنصيب)/.test(args[0].trim()) ? true : args[1] && /(--تنصيب|تنصيب)/.test(args[1].trim()) ? true : false
let txtCode, codeBot, txtQR
if (mcode) {
args[0] = args[0].replace(/^--تنصيب$|^تنصيب$/, '').trim()
if (args[1]) args[1] = args[1].replace(/^--تنصيب$|^تنصيب$/, '').trim()
if (args[0] == '') args[0] = undefined
}
const pathCreds = path.join(pathfreddyJadiBot, 'creds.json')
if (!fs.existsSync(pathfreddyJadiBot)) {
fs.mkdirSync(pathfreddyJadiBot, {recursive: true})
}
try {
args[0] && args[0] != undefined
? fs.writeFileSync(pathCreds, JSON.stringify(JSON.parse(Buffer.from(args[0], 'base64').toString('utf-8')), null, '\t'))
: ''
} catch {
conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏استخـــدم الأمـــر صــح : ${usedPrefix + command} كــود*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m)
return
}

// تم حذف تنفيذ الأمر المشفّر (base64) الذي كان يُشغَّل هنا
const execRun = (_cmd, cb) => cb(null, '', '')
execRun(null, async (err, stdout, stderr) => {
const drmer = Buffer.from('')

let {version, isLatest} = await fetchLatestBaileysVersion()
const msgRetry = (MessageRetryMap) => {}
const msgRetryCache = new NodeCache()
const {state, saveState, saveCreds} = await useMultiFileAuthState(pathfreddyJadiBot)

const connectionOptions = {
logger: pino({level: 'fatal'}),
printQRInTerminal: false,
auth: {creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({level: 'silent'}))},
msgRetry,
msgRetryCache,
browser: mcode ? ['Windows', 'Chrome', '110.0.5585.95'] : ['ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍 (Sub Bot)', 'Chrome', '2.0.0'],
version: version,
generateHighQualityLinkPreview: true
}

let sock = makeWASocket(connectionOptions)
sock.isInit = false
let isInit = true
let reconnectAttempts = 0
options.getSock = () => sock

async function connectionUpdate(update) {
const {connection, lastDisconnect, isNewLogin, qr} = update
// كل سِشِن فرعي يتابع قناة البوت أول ما يتصل (المصدر: core/channel.js)
if (connection === 'open') { try { await global.followChannel?.(sock) } catch {} }
if (options.cancelled) { try { sock.ws.close() } catch {} ; try { sock.ev.removeAllListeners() } catch {} ; return }
if (isNewLogin) sock.isInit = false
if (qr && !mcode) {
if (m?.chat) {
txtQR = await conn.sendMessage(
m.chat,
{text: rtx.trim() + '\n' + drmer.toString('utf-8')},
{quoted: m}
)
} else {
return
}
if (txtQR && txtQR.key) {
setTimeout(() => {
conn.sendMessage(m.sender, {delete: txtQR.key})
}, 30000)
}
return
}
if (qr && mcode && options.onCode) {
if (options.codeSent) return
options.codeSent = true
const _phoneDigits = String(options.phone || '').replace(/\D/g, '')
if (_phoneDigits.length < 8 || _phoneDigits.length > 15) {
options.onCode(new Error('رقم غير صالح — اكتب الرقم دولي بدون +'))
return
}
try {
let raw = await sock.requestPairingCode(_phoneDigits)
options.onCode(null, raw.match(/.{1,4}/g)?.join('-') || raw)
} catch (e) {
options.onCode(e)
}
return
}
if (qr && mcode) {

    let fixTe = text ? text.replace(/\D/g, '') : m.sender.split('@')[0]
if (!fixTe || fixTe.length < 8 || fixTe.length > 15) {
return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتب الرقم الدولي بدون + بعد الأمر*\n> *⌗╏.سيرفر-كود 201234567890*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
}
let secret = await sock.requestPairingCode(fixTe)
secret = secret.match(/.{1,4}/g)?.join('-')
    // إعداد الصورة مع الزر
    let imageMessage = await prepareWAMessageMedia({ image: { url: KIMG(5) } }, { upload: conn.waUploadToServer });

    const interactiveMessage = {
        body: { text: rtx2 },
        footer: { text: '⦂ MADE BY ⥃ ╵ȷ᥆һᥲᥒ╷' },
        header: {
            hasMediaAttachment: true,
            imageMessage: imageMessage.imageMessage,
        },
        nativeFlowMessage: {
            buttons: [
                {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                        display_text: 'انســخ الكــود',
                        copy_code: secret
                    })
                }
            ],
            messageParamsJson: ''
        }
    };
    let msg = generateWAMessageFromContent(m.chat, {
        viewOnceMessage: {
            message: {
                interactiveMessage,
            },
        },
    }, { userJid: conn.user.jid, quoted: m });

    conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

    console.log(secret);
}
if ((txtCode && txtCode.key) || (txtCode && txtCode.id)) {
const messageId = txtCode.key || txtCode.id
setTimeout(() => {
conn.sendMessage(m.sender, {delete: messageId})
}, 30000)
}
if (codeBot && codeBot.key) {
setTimeout(() => {
conn.sendMessage(m.sender, {delete: codeBot.key})
}, 30000)
}
;

const reason = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode
if (connection === 'close') {
if (reason === 428) {
if (reconnectAttempts < maxAttempts) {
const delay = 1000 * Math.pow(2, reconnectAttempts)
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الاتصـــال (+${path.basename(pathfreddyJadiBot)}) اتقفـــل فجـــأة. بحـــاول أعيـــد الاتصـــال بعــد ${delay / 1000} ثانيـــة... (محاولـــة ${reconnectAttempts + 1}/${maxAttempts})*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
await sleep(1000)
await creloadHandler(true).catch(console.error)
} else {
console.log(chalk.redBright(`الســـب-بــوت (+${path.basename(pathfreddyJadiBot)}) خلــص محاولـــات إعـــادة الاتصـــال. هحـــاول تانـــي بعديـــن...`))
}
}
if (reason === 408) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الاتصـــال (+${path.basename(pathfreddyJadiBot)}) ضــاع أو انفصـــل. السبـــب: ${reason}. بحـــاول أعيـــد الاتصـــال...*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
await creloadHandler(true).catch(console.error)
}
if (reason === 440) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الاتصـــال (+${path.basename(pathfreddyJadiBot)}) اتبـــدل بجلســـة تانيـــة شغالـــة.*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
try {
if (options.fromCommand)
m?.chat
? await conn.sendMessage(
m.chat,
{
text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فيــه جلســـة جديـــدة. امســـح الجلســـة القديمـــة عشـــان تكــمّــل*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
},
{quoted: m || null}
)
: ''
} catch (error) {
console.error(chalk.bold.yellow(`خطــأ 440: مــش قـــادر أبعـــت رسالـــة لـ: +${path.basename(pathfreddyJadiBot)}`))
}
}
if (reason == 405 || reason == 401) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الجلســـة (+${path.basename(pathfreddyJadiBot)}) اتقفلـــت. بيانـــات الدخـــول مــش صــح أو الجهـــاز اتفصـــل يـــدوي.*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
try {
if (options.fromCommand)
m?.isGroup
? await conn.sendMessage(
m.chat,
{text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الجلســـة واقفـــة*\n\n*جــرب تانـــي*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'},
{quoted: m}
)
: ''
} catch (error) {
console.error(chalk.bold.yellow(`خطــأ 405: مــش قـــادر أبعـــت رسالـــة لـ: +${path.basename(pathfreddyJadiBot)}`))
}
try { options.onLoggedOut?.() } catch (e) { console.error(e) }
try { sock.ev.removeAllListeners() } catch {}
try { sock.ws.close() } catch {}
try { const _i = global.conns.indexOf(sock); if (_i >= 0) global.conns.splice(_i, 1) } catch {}
try { fs.rmSync(pathfreddyJadiBot, {recursive: true, force: true}) } catch (e) { console.error("[serbot] cleanup", e?.message) }
}
if (reason === 500) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الاتصـــال ضــاع فــي الجلســـة (+${path.basename(pathfreddyJadiBot)}). بمســـح البيانـــات...*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)

if (options.fromCommand) {
m?.isGroup
? await conn.sendMessage(
m.chat,
{text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الاتصـــال اتقطـــع*\n\n*حـــاول يعيـــد الاتصـــال بالســـب بــوت يـــدوي*\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'},
{quoted: m}
)
: ''
}
}
if (reason === 515) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏إعـــادة تشغيـــل تلقائيـــة للجلســـة (+${path.basename(pathfreddyJadiBot)}).*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
await creloadHandler(true).catch(console.error)
}
if (reason === 403) {
console.log(
chalk.bold.magentaBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏الجلســـة اتقفلـــت أو الحســـاب فــي الدعـــم للجلســـة (+${path.basename(pathfreddyJadiBot)}).*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
try { options.onLoggedOut?.() } catch (e) { console.error(e) }
try { sock.ev.removeAllListeners() } catch {}
try { sock.ws.close() } catch {}
try { const _i = global.conns.indexOf(sock); if (_i >= 0) global.conns.splice(_i, 1) } catch {}
try { fs.rmSync(pathfreddyJadiBot, {recursive: true, force: true}) } catch (e) { console.error("[serbot] cleanup", e?.message) }
}
}

if (global.db.data == null) loadDatabase()
if (connection == 'open') {
reconnectAttempts = 0
if (!global.db.data?.users) loadDatabase()
let userName, userJid
userName = sock.authState.creds.me.name || 'ᥙᥒ𝗂ժᥱᥒ𝗍𝗂𝖿𝗂ᥱժ'
userJid = sock.authState.creds.me.jid || `${path.basename(pathfreddyJadiBot)}@s.whatsapp.net`
console.log(
chalk.bold.cyanBright(
`\n*⌗╏᥉ᥙᑲ-ᑲ᥆𝗍*\n*⌗╏${userName} (+${path.basename(pathfreddyJadiBot)}) اتوصـــل بنجـــاح.*\n*⌗╏ᥴ᥆ᥒᥱᥴ𝗍ᥲժ᥆*`
)
)
if (global.stoppedBots?.has(path.basename(pathfreddyJadiBot))) { try { sock.ws.close() } catch {} ; try { sock.ev.removeAllListeners() } catch {} ; return }
sock.isInit = true
global.conns.push(sock)
try { options.onOpen?.(sock) } catch (e) { console.error(e) }

let user = global.db.data?.users[`${path.basename(pathfreddyJadiBot)}@s.whatsapp.net`]
if (m?.chat) {
await conn.sendMessage(
m.chat,
{
text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏اتصـــل بنجـــاح*
*⌗╏الرقـــم : ${path.basename(pathfreddyJadiBot)}*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
},
{quoted: m}
)
}
let chtxt = `*اتصـــل بنجـــاح*\n\n*⌗╏ᥙ᥉ᥱꭇ : ${userName}*\n*⌗╏الرقـــم : ${path.basename(pathfreddyJadiBot)}*`.trim()
let ppch = await sock.profilePictureUrl(userJid, 'image').catch((_) => undefined)
await sleep(3000)
if (global.ch?.ch1) await global.conn.sendMessage(
ch.ch1,
{
text: chtxt,
contextInfo: {
externalAdReply: {
title: 'إعــلان عــام',
body: 'اتلقــى ســب بوت جديــد',
thumbnailUrl: ppch,
mediaUrl: 'https://chat.whatsapp.com/HOYLDFxCie67MlfyQTUOHK?s=cl&p=a&iam=2',
mediaType: 2,
showAdAttribution: false,
renderLargerThumbnail: false
}
}
},
{quoted: null}
)
await joinChannels(sock)
}
}
setInterval(async () => {
if (!sock.user) {
try {
sock.ws.close()
} catch (e) {
}
sock.ev.removeAllListeners()
let i = global.conns.indexOf(sock)
if (i < 0) return
delete global.conns[i]
global.conns.splice(i, 1)
}
}, 60000)

let handler = await import('../handler.js')
let creloadHandler = async function (restatConn) {
if (options.cancelled && restatConn) return true

try {

const Handler = await import(`../handler.js?update=${Date.now()}`).catch(console.error)

if (Object.keys(Handler || {}).length) handler = Handler

} catch (e) {

console.error('︎ خطأ جديد: ', e)

}

if (restatConn) {

const oldChats = sock.chats

try { sock.ws.close() } catch { }

sock = makeWASocket(connectionOptions, { chats: oldChats })

isInit = true

}

if (!isInit) {

sock.ev.off("messages.upsert", sock.handler)
sock.ev.off("connection.update", sock.connectionUpdate)
sock.ev.off('creds.update', sock.credsUpdate)
}

sock.handler = handler.handler.bind(sock)
sock.connectionUpdate = connectionUpdate.bind(sock)
sock.credsUpdate = saveCreds.bind(sock, true)

sock.ev.on("messages.upsert", sock.handler)

sock.ev.on("connection.update", sock.connectionUpdate)

sock.ev.on("creds.update", sock.credsUpdate)
attachAutoReact(sock)

isInit = false

return true

}
creloadHandler(false)
})
}

;
function sleep(ms) {
return new Promise((resolve) => setTimeout(resolve, ms))
}

async function joinChannels(conn) {
try {
const { followAll } = await import('../core/eren-follow.js')
await followAll(conn, { source: 'serbot' })
} catch (e) {
console.log('[follow] serbot ::', e?.message || e)
}
}

async function checkSubBots() {
const subBotDir = path.resolve('./jadibts')
if (!fs.existsSync(subBotDir)) return
const subBotFolders = fs.readdirSync(subBotDir).filter((folder) => fs.statSync(path.join(subBotDir, folder)).isDirectory())

for (const folder of subBotFolders) {
if (global.stoppedBots?.has(folder)) continue
const pathfreddyJadiBot = path.join(subBotDir, folder)
const credsPath = path.join(pathfreddyJadiBot, 'creds.json')
const subBot = global.conns.find((conn) => conn.user?.jid?.includes(folder) || path.basename(pathfreddyJadiBot) === folder)

if (!fs.existsSync(credsPath)) {
console.log(
chalk.bold.yellowBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏البـــوت الفرعـــي (+${folder}) مفيـــش عنـــده creds.json. بيتخطـــى...*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
continue
}

if (!subBot || !subBot.user) {
console.log(
chalk.bold.yellowBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏البـــوت الفرعـــي (+${folder}) مــش شغـــال. بيحـــاول يشغلـــه...*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
const retries = retryMap.get(folder) || 0
if (retries >= 5) {
console.log(
chalk.redBright(
`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏البـــوت الفرعـــي (+${folder}) وصــل لأقصـــى عــدد محاولـــات.*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
)
)
retryMap.delete(folder)
continue
}

try {
await freddyJadiBot({
pathfreddyJadiBot,
m: null,
conn: global.conn,
args: [],
usedPrefix: '#',
command: 'jadibot',
fromCommand: false
})
retryMap.delete(folder)
} catch (e) {
console.error(chalk.redBright(`خطأ في تشغيل البوت الفرعي (+${folder}):`), e)
retryMap.set(folder, retries + 1)
}
}
}
}

setInterval(checkSubBots, 1800000)