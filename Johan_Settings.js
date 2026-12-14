// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./core/eren-follow.js').then((m) => m.followSoon('Johan_Settings.js')).catch(() => {}) } catch {}
import "./core/env.js"
import { watchFile, unwatchFile } from "fs"
import chalk from "chalk"
import { fileURLToPath } from "url"
import fs from "fs"

// ── إعدادات التشغيل: كله هنا، مفيش .env خالص ──
global.botNumber = ""                  // رقم واتساب البوت بكود الدولة بدون + (فاضي = البوت يسأل في الكونسول)
global.ownerNumbers = "201064519768"   // المالكين، مفصولين بفاصلة
global.execOwnerNumbers = ""           // أوامر الشل/eval — فاضي = أول رقم في ownerNumbers
global.webInstall = true               // موقع التنصيب يشتغل مع البوت (false = يتقفل)
global.maxBots = 50                    // أقصى عدد بوتات فرعية
global.tgInstaller = false             // بوت تنصيب تيليجرام (true = يشتغل)
global.tunnelEnabled = true            // نفق cloudflared للرابط العام (false = مفيش نفق)
global.cfTunnelToken = ""              // توكن نفق دائم من Cloudflare (فاضي = نفق مؤقت)
global.apiSecret = ""                  // سر API لموقع التنصيب (فاضي = سر مؤقت للجلسة)
global.vercel = { token: "", edgeConfigId: "", teamId: "" } // نشر رابط النفق على Vercel (اختياري)

// قائمة المالكين الأساسيين
global.owner = String(global.ownerNumbers || "201064519768").split(",").map((v) => v.trim()).filter(Boolean)
// أوامر الشل/eval مقفولة على الأرقام دي بس (افتراضيًا أول مالك)
global.execOwners = String(global.execOwnerNumbers || global.owner[0]).split(",").map((v) => v.trim()).filter(Boolean)

// قائمة العلامات الخاصة (suittag) مع إضافة الرقم الجديد
global.suittag = [...global.owner]

// قائمة المستخدمين المميزين
global.prems = []

global.libreria = "Baileys Multi Device"
global.vs = "^1.8.2|Latest"
global.nameqr = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.sessions = "Sessions/Principal"
global.jadi = "Sessions/SubBot"
global.yukiJadibts = true

global.botname = "eren"
global.textbot = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.dev = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.author = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.etiqueta = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.packname = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.wm = "ᥱꭇᥱᥒ ᑲ᥆𝗍"
global.currency = "¥enes"
global.banner = ""
global.icono = ""
global.catalogo = fs.readFileSync('./assets/images/catalogo.jpg')
// local Eren images (e01..e15): KIMG(n) = absolute file path (for { url }), KBUF(n) = Buffer
const EREN_IMG_FILES = Array.from({ length: 15 }, (_, i) => `e${String(i + 1).padStart(2, '0')}.jpg`)
global.KIMG = (n) => {
  const i = ((Math.trunc(Number(n) || 1) - 1) % EREN_IMG_FILES.length + EREN_IMG_FILES.length) % EREN_IMG_FILES.length
  return fileURLToPath(new URL(`./assets/eren/${EREN_IMG_FILES[i]}`, import.meta.url))
}
global.KBUF = (n) => fs.readFileSync(global.KIMG(n))

global.group = "https://chat.whatsapp.com/HOYLDFxCie67MlfyQTUOHK?s=cl&p=a&iam=2"
global.community = "https://chat.whatsapp.com/KcLzu10RzTnFnhH62ubGrV?s=cl&p=a&iam=2"
global.channel = '' // بتتجاب من core/channel.js
global.github = ""
global.gmail = ""
global.ch = {} // بتتجاب من core/channel.js

global.APIs = {
    xyro: { url: "https://api.xyro.site", key: null },
    yupra: { url: "https://api.yupra.my.id", key: null },
    vreden: { url: "https://api.vreden.web.id", key: null },
    delirius: { url: "https://api.delirius.store", key: null },
    zenzx: { url: "https://api.zenzxz.my.id", key: null },
    siputzx: { url: "https://api.siputzx.my.id", key: null }
}

// ==================== 🤖 بوت تنصيب تيليجرام ====================
global.telegram = {
    enabled: true,
    token: "",
    developers: ["9271975770"],
    devUsername: "@Mahmoud_VA",
    channel: "https://t.me/Johhan_Nv",                               // رابط قناتك (اختياري)
    siteUrl: "https://tanjiro-subweb.vercel.app",                               // رابط موقع التنصيب (اختياري)؛ إن تُرك فارغا يُستخدم رابط النفق تلقائيا
    forceSub: ["https://t.me/Johhan_Nv"],                              // اشتراك إجباري مثل ["@mychannel"] (البوت يجب أن يكون مشرفا فيها)
    defaultLimit: 3,                           // عدد البوتات للمستخدم المجاني
    vipLimit: 20,                              // عدد البوتات لمستخدم VIP
    maxBotsTotal: 200,                         // الحد الأقصى لكل البوتات
    allowRestart: true,                        // زر إعادة التشغيل في لوحة المطور
    images: {}                                 // (اختياري) روابط صور بدل مجلد telegram_images: { welcome: "https://..." }
}

let file = fileURLToPath(import.meta.url)
watchFile(file, () => {
    unwatchFile(file)
    console.log(chalk.redBright("Update 'settings.js'"))
    import(`${file}?update=${Date.now()}`)
})


global.kb = { turnstileSite: "", turnstileSecret: "" } // kb-secret — فاضي = فحص turnstile متوقف
