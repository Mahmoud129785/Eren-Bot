import fetch from 'node-fetch'
import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys'
async function sendList(conn, jid, data, quoted) {
    const msg = generateWAMessageFromContent(jid, {
        viewOnceMessage: {
            message: {
                interactiveMessage: proto.Message.InteractiveMessage.create({
                    header: proto.Message.InteractiveMessage.Header.create({ title: data.title, hasMediaAttachment: false }),
                    body: proto.Message.InteractiveMessage.Body.create({ text: data.body }),
                    footer: proto.Message.InteractiveMessage.Footer.create({ text: data.footer }),
                    nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                        buttons: [{
                            name: 'single_select',
                            buttonParamsJson: JSON.stringify({
                                title: 'اختار تطبيق',
                                sections: data.sections
                            })
                        }]
                    })
                })
            }
        }
    }, { quoted });

    await conn.relayMessage(jid, msg.message, { messageId: msg.key.id });
}

let handler = async (m, { conn, args, text, command, usedPrefix = '.' }) => {
    if (!text) {
        return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏تحميـــل تطبيقـــات APK مــع ملفـــات OBB لــو متاحـــة*\n\n*⌗╏مثـــال*\n*⌗╏.تطبيق_بــرو𝟐 𝖿ꭇᥱᥱ 𝖿𝗂ꭇᥱ*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
    }

    // إذا كانت المدخلة تبدو مثل اسم الحزمة (تم اختيارها من القائمة)
    if (/^[a-z][\w]*(\.[\w]+){2,}$/i.test(text.trim())) {
        await m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏بيحمـــل الـAPK المختـــار...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        try {
            const info = await تطبيقinfo(text.trim());
            const res = await تطبيق(text.trim());

            if (res.size > 2000000000) {
                throw 'ملف الـAPK كبير أوي. الأقصى 𝟐 جيجا';
            }

            await conn.sendMessage(m.chat, {
                image: { url: info.icon },
                caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اســم التطبيـــق : ${info.name}*\n*⌗╏الباكـــدج : ${info.packageN}*\n\n*⌗╏بيحمـــل الملـــف...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
                footer: 'مُحمّل APK',
                quoted: m
            });

            await conn.sendMessage(
                m.chat,
                { document: { url: res.download }, mimetype: res.mimetype, fileName: res.fileName },
                { quoted: m }
            );

            if (info.obb) {
                await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏بيحمـــل ملــف OBB لـ ${info.name}...*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);

                const obbRes = await fetch(info.obb_link, { method: 'HEAD' });
                const obbMimetype = obbRes.headers.get('content-type');

                const obbFileName = decodeURIComponent(info.obb_link.split('/').pop().split('?')[0]);

                await conn.sendMessage(
                    m.chat,
                    { document: { url: info.obb_link }, mimetype: obbMimetype, fileName: obbFileName },
                    { quoted: m }
                );
            }
        } catch (e) {
            console.error(e);
            await m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏فشــل تحميـــل الـAPK.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }
        return;
    }

    // وضع البحث
    await m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏بيـــدور علــى تطبيقـــات APK...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    try {
        const apps = await searchApkList(text);
        if (!apps.length) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش تطبيقـــات.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

        const sections = [{
            title: "نتايج البحث",
            rows: apps.map(app => ({
                title: String(app.name).slice(0, 24),
                description: app.package,
                id: `${usedPrefix}تطبيق_برو2 ${app.package}`
            }))
        }];

        await sendList(conn, m.chat, {
            title: "لستة التطبيقات",
            body: "اختــار تطبيــق تحمّلــه",
            footer: "⌗╏ᥲρ𝗍᥆𝗂ժᥱ",
            sections
        }, m);
    } catch (e) {
        console.error(e);
        await m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏حصــل خطــأ وأنـــت بتجيـــب التطبيقـــات.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    }
};

handler.command = /^تطبيق_برو2$/i;
handler.help = ['تطبيق'];
handler.tags = ['downloader'];
handler.premium = false;
handler.register = false;

export default handler;

//  الدوال المساعدة

async function searchApkList(query) {
    const res = await fetch('http://ws75.aptoide.com/api/7/apps/search?query=' + encodeURIComponent(query) + '&limit=10');
    const json = await res.json();
    return json.datalist.list.map(app => ({
        name: app.name,
        package: app.package
    }));
}

async function تطبيقinfo(packageName) {
    const res = await fetch('http://ws75.aptoide.com/api/7/apps/search?query=' + encodeURIComponent(packageName) + '&limit=1');
    const json = await res.json();
    const app = json.datalist.list[0];

    if (!app) throw 'التطبيق مش موجود.';

    let obb_link, obb = false;
    try {
        obb_link = app.obb.main.path;
        obb = true;
    } catch {
        obb_link = null;
    }

    return {
        obb,
        obb_link,
        name: app.name,
        icon: app.icon,
        packageN: app.package
    };
}

async function تطبيق(packageName) {
    const res = await fetch('http://ws75.aptoide.com/api/7/apps/search?query=' + encodeURIComponent(packageName) + '&limit=1');
    const json = await res.json();
    const app = json.datalist.list[0];

    const download = app.file.path;
    const fileName = app.package + '.تطبيق';
    const head = await fetch(download, { method: 'HEAD' });
    const size = head.headers.get('content-length');
    const mimetype = head.headers.get('content-type');

    return { fileName, mimetype, download, size };
}