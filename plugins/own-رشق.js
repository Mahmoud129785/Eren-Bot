/**
 *  WhatsApp Channel Reaction Injector — أمر رشق تفاعلات قنوات الواتساب
 * ⏤͟͞ू⃪𝑵𝜩𝒁𝑼𝑲̤͝𝜣͓ۧٛ͢ ͝ 𝑩𝜣𝑻 */

import axios from "axios";

// زخرفة القوالب بناءً على ثيم نيزوكو الخاص بك
const startDeco = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;
const endDeco   = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

const BASE_URL = "https://react-channelwa.vercel.app/api";

const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 13; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
];

let usedUAs = [];

function getRandomUA() {
    let available = USER_AGENTS.filter(ua => !usedUAs.includes(ua));
    if (available.length === 0) {
        usedUAs = [];
        available = USER_AGENTS;
    }
    const random = available[Math.floor(Math.random() * available.length)];
    usedUAs.push(random);
    return random;
}

// دالة لتنظيف وفصل الإيموجيات المكتوبة بفاصلة كقيمة مدخلة للـ API
function formatEmojis(emojiInput) {
    if (emojiInput.includes(',')) return emojiInput;
    const emojiRegex = /[\p{Emoji}\uFE0F\u20E3]/gu;
    const matches = emojiInput.match(emojiRegex);
    if (matches && matches.length > 0) {
        return matches.join(',');
    }
    return emojiInput;
}

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// جلب التوكن وجلسة العمل للحماية الفيك
async function getCsrfToken(retry = 3) {
    for (let i = 0; i < retry; i++) {
        try {
            const response = await axios.get(`${BASE_URL}/csrf-token`, {
                timeout: 10000,
                headers: { 'User-Agent': getRandomUA(), 'Referer': 'https://react-channelwa.vercel.app/' }
            });
            return response.data;
        } catch (error) {
            if (error.response?.status === 429) {
                const resetTime = error.response.headers['ratelimit-reset'] || 2;
                await delay(resetTime * 1000);
            } else if (i < retry - 1) {
                await delay(2000);
            } else {
                throw error;
            }
        }
    }
}

// تسجيل جهاز وهمي لإرسال الطلب من خلاله
async function registerDevice(deviceId, sessionId, retry = 3) {
    for (let i = 0; i < retry; i++) {
        try {
            const response = await axios.post(`${BASE_URL}/register-device`, { deviceId }, { 
                headers: { 'Content-Type': 'application/json', 'X-Session-Id': sessionId, 'User-Agent': getRandomUA() },
                timeout: 15000
            });
            return response.data;
        } catch (error) {
            if (error.response?.status === 429) {
                const resetTime = error.response.headers['ratelimit-reset'] || 2;
                await delay(resetTime * 1000);
            } else if (i < retry - 1) {
                await delay(2000);
            } else {
                throw error;
            }
        }
    }
}

// إرسال وحقن التفاعلات مباشرة للرابط
async function sendReaction(deviceKey, url, emojis, csrfToken, sessionId, retry = 3) {
    for (let i = 0; i < retry; i++) {
        try {
            const response = await axios.post(`${BASE_URL}/inject`, { deviceKey, url, emojis, csrfToken, sessionId }, { 
                headers: { 'Content-Type': 'application/json', 'X-Session-Id': sessionId, 'User-Agent': getRandomUA() },
                timeout: 30000
            });
            return response.data;
        } catch (error) {
            if (error.response?.status === 429) {
                const resetTime = error.response.headers['ratelimit-reset'] || 2;
                await delay(resetTime * 1000);
            } else if (i < retry - 1) {
                await delay(2000);
            } else {
                throw error;
            }
        }
    }
}

/* ================= المعالج التابع للبوت ================= */

let handler = async (m, { conn, text, usedPrefix, command }) => {
    // التحقق من المدخلات عبر تقسيم النص باستخدام علامة "|"
    let [url, emojisRaw] = text.split('|');
    
    if (!url || !url.trim()) {
        return m.reply(
            `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏طريقـــة استخـــدام غلــط!*\n\n*الصيغـــة الصـــح*\n*⌗╏${usedPrefix + command} ρ᥆᥉𝗍_ᥣ𝗂ᥒƙ | ᥱm᥆ȷ𝗂𐑈*\n\n*مثـــال عملـــي*\n*⌗╏${usedPrefix + command} https://whatsapp.com/channel/0029VbE4YdH60eBYHzzl4h2C/3186*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        );
    }

    url = url.trim();
    // إذا لم يحدد المستخدم ايموجيات معينة نضع قائمة افتراضية مميزة
    let emojisInput = emojisRaw ? emojisRaw.trim() : "🪽";
    const emojis = formatEmojis(emojisInput);

    // إرسال رسالة تلميح لبدء العملية
    await m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ببـــدأ حقــن الرياكشـــن علــى البوســـت، استنـــى كــام ثانيـــة...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');

    try {
        // 1🪽⃣ جلب توكن الـ CSRF والـ Session ID
        const { token: csrfToken, sessionId } = await getCsrfToken();
        
        // 2🪽⃣ إنشاء رمز جهاز وهمي عشوائي (Device Spoofing)
        const deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // 3🪽⃣ تسجيل الجهاز الوهمي في السيرفر
        const register = await registerDevice(deviceId, sessionId);
        
        let result = { success: false, message: 'العمليــة فشــلت' };
        
        // 4🪽⃣ إذا تم التسجيل بنجاح، نقوم برشق التفاعلات فوراً
        if (register.success && register.deviceKey) {
            result = await sendReaction(register.deviceKey, url, emojis, csrfToken, sessionId);
        }
        
        // تصفية تفاصيل النجاح القادمة من السيرفر (تحويلها من الإندونيسية لعربية لثيم البوت)
        const successDetails = (result.details || []).map(d => {
            return d.replace('berhasil', 'بنجاح').replace('Gagal', 'فشل').replace('proses', 'معالجة');
        });

        // 5🪽⃣ بناء رسالة النتيجة النهائية باستايل نيزوكو الفاخر
        let responseText = `*تقيــر رياكشــن القنــاة*\n\n`;
        responseText += `*⌗╏᥉𝗍ᥲ𝗍ᥙ𐑈 : ${result.success ? 'العملية نجحت 100%' : 'الحقـــن فشـــل'}*\n`;
        responseText += `*⌗╏لينك البوست : ${url}*\n`;
        responseText += `*⌗╏الإيموجيـــز المستخدمـــة : ${emojis.split(',').join(' ')}*\n\n`;
        
        responseText += `${startDeco}\n`;
        responseText += `تفاصيــل السيرفــر\n`;
        if (successDetails.length > 0) {
            successDetails.forEach((detail, index) => {
                responseText += `*⌗╏${index + 1} - ${detail}*\n`;
            });
        } else {
            responseText += `  - ${result.message || 'مفيش تفاصيل زيادة من الـ API.'}\n`;
        }
        responseText += `${endDeco}`;

        await conn.sendMessage(m.chat, { text: responseText.trim() }, { quoted: m });

    } catch (e) {
        console.error(e);
        await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنحـــاول نبعـــت الرياكشـــن*\n${e.message || e}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }
};

handler.help = ['رشق'];
handler.tags = ['tools', 'owner','section10'];
handler.command = /^(رشق|رشق-تفاعلات|react-channel)$/i;

// يمكنك إزالة هذا السطر إذا كنت تريد إتاحة الأمر لكل الأعضاء وليس المطورين فقط
handler.owner = true; 

export default handler;