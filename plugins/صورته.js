import { EREN } from './helpers/decoration.js'

const SEC = 'قـسـم اوامـر الأعـضـاء'

let handler = async (m, { conn, usedPrefix }) => {
    try {
        // تحديد المستخدم المستهدف بنفس المنطق
        let who = m.quoted
            ? m.quoted.sender
            : m.mentionedJid && m.mentionedJid[0]
            ? m.mentionedJid[0]
            : m.fromMe
            ? conn.user.jid
            : m.sender;

        // صورة البروفايل فقط
        let pp = await conn.profilePictureUrl(who, 'image')
            .catch(() => null);

        if (!pp) {
            // محاولة جودة منخفضة إذا فشلت العالية
            pp = await conn.profilePictureUrl(who, 'preview')
                .catch(() => null);
        }

        if (!pp) {
            // إذا لم توجد صورة، نستخدم صورة افتراضية
            pp = 'https://i.postimg.cc/xTTgKc2W/IMG-20250801-WA0019.jpg';
        }

        // جلب اسم المستخدم للمنشن
        let username = await conn.getName(who);

        // إرسال الصورة فقط مع منشن في الكابشن (كما في الكود الأصلي)
        await conn.sendMessage(
            m.chat,
            {
                image: { url: pp },
                caption: EREN(SEC, [`🪽 صـورة ${username}`], '🪽'),
                mentions: [who] // المنشن كما في الكود الأصلي
            },
            { quoted: m }
        );

    } catch (error) {
        console.error('خطأ في جلب الصورة:', error);
        m.reply(EREN(SEC, ['🪽 حـدث خـطـأ فـي جـلـب الـصـورة'], '🪽'));
    }
};

// إعدادات الهاندلر
handler.help = ['بروفايلي'];
handler.tags = ['group', 'section4'];
handler.command = ['صورته'];

export default handler;
