import fetch from 'node-fetch';
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { fileTypeFromBuffer } from 'file-type';

let handler = async (m, { conn, command, text, args, usedPrefix }) => {
if (command === 'تطبيق_برو') {
if (!text) {
return await conn.sendMessage(m.chat, {
text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب اســم التطبيـــق اللـــي عايـــز تبحـــث عنــه.*\n\n*⌗╏مثـــال*\n*⌗╏${usedPrefix + command} 𝖿ᥲᥴᥱᑲ᥆᥆ƙ*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
}, { quoted: m });
}

await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });  

try {  
  const results = await searchApk(text);  

  const uniqueApps = [];  
  const seenNames = new Set();  

  for (const app of results) {  
    if (!seenNames.has(app.name)) {  
      seenNames.add(app.name);  
      uniqueApps.push(app);  
    }  
  }  

  if (!uniqueApps.length) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش تطبيقـــات بالاســـم ده.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");  

  const apps = uniqueApps.slice(0, 10);  
  const thumbnail = await prepareWAMessageMedia({ image: { url: apps[0].icon } }, { upload: conn.waUploadToServer });  

  let msgText = `*⌗╏النتايـــج لـ : ${text}*\n\n`;  
  msgText += apps.map((app, i) => ` ${i + 1}. ${app.name}`).join("\n");  

  const buttons = apps.map((app, i) => ({  
    name: 'quick_reply',  
    buttonParamsJson: JSON.stringify({  
      display_text: `⬇️ ${i + 1}. ${app.name}`,  
      id: `.تنزيل-تطبيق_برو ${app.package}`  
    })  
  }));  

  const msg = generateWAMessageFromContent(m.chat, {  
    viewOnceMessage: {  
      message: {  
        interactiveMessage: {  
          body: { text: msgText },  
          footer: {   
            text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯"   
          },  
          header: {  
            hasMediaAttachment: true,  
            imageMessage: thumbnail.imageMessage,  
          },  
          nativeFlowMessage: {  
            buttons,  
            messageParamsJson: "",  
          }  
        }  
      }  
    }  
  }, { userJid: conn.user.jid, quoted: m });  

  await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });  

} catch (e) {  
  await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*حصــل خطــأ أثنـــاء البحـــث.*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });  
  console.error(e);  
}

} else if (command === 'تنزيل-تطبيق_برو') {
if (!args[0]) {
throw ' مثال: \n ' + usedPrefix + command + 'ᥴ᥆m.𝖿ᥲᥴᥱᑲ᥆᥆ƙ.ᥣ𝗂𝗍ᥱ\n\nاستخـــدم الـ ID الظاهـــر فــي نتايـــج البحـــث.';
}

conn.sendMessage(m.chat, { react: { text: "", key: m.key } });  

try {  
  let info = await apkinfo(args[0]);  
  let res = await apk(args[0]);  

  let { buffer, size, mimetype } = await downloadApkBuffer(res.download);  

  if (size > 990 * 1024 * 1024) {  
    throw 'ملف الـAPK كبير أوي، الأقصى 𝟗𝟗𝟎 ميجا.';  
  }  

  await conn.sendMessage(m.chat, {  
    image: { url: info.icon },  
    caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏التطبيـــق : ${info.name}*\n*⌗╏𝗂ժ : ${info.packageN}*\n*⌗╏الحجـــم : ${(size / 1024 / 1024).toFixed(2)} ميجـــا*\n\n*⌗╏بيبعـــت التطبيـــق...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,  
    footer: '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯',  
  });  

  await conn.sendMessage(  
    m.chat,  
    {  
      document: buffer,  
      fileName: `${info.packageN}.apk`,  
      mimetype  
    },  
    { quoted: m }  
  );  

} catch (e) {  
  console.error(e);  
  m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏حصــل خطــأ أثنـــاء تحميـــل التطبيـــق.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');  
}

}
};

handler.command = ['تنزيل-تطبيق_برو'];
handler.help = ['تطبيق_برو', 'تنزيل-تطبيق_برو'];
handler.tags = ['downloader'];
export default handler;

// === FUNCTIONS ===
async function searchApk(query) {
const res = await fetch(`https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(query)}&limit=10`);
const json = await res.json();
return json.datalist.list.map(app => ({
name: app.name,
package: app.package,
size: app.size,
icon: app.icon,
downloadLink: app.file.path
}));
}

async function apkinfo(packageName) {
const res = await fetch(`https://ws75.aptoide.com/api/7/apps/search?query=${packageName}&limit=1`);
const json = await res.json();
const app = json.datalist.list[0];
if (!app) throw 'التطبيق مش موجود.';

return {
name: app.name,
icon: app.icon,
packageN: app.package,
download: app.file.path
};
}

async function apk(packageName) {
const res = await fetch(`https://ws75.aptoide.com/api/7/apps/search?query=${packageName}&limit=1`);
const json = await res.json();
const app = json.datalist.list[0];
if (!app || !app.file.path) throw 'مفيش لينك تحميل للتطبيق ده.';

return {
fileName: app.package + '.apk',
download: app.file.path
};
}

async function downloadApkBuffer(url) {
const res = await fetch(url);
if (!res.ok) throw 'فشل تحميل الملف من السيرفر';

const buffer = await res.buffer();
const fileType = await fileTypeFromBuffer(buffer);
const mimetype = fileType?.mime || 'application/vnd.android.package-archive';

return { buffer, size: buffer.length, mimetype };
}