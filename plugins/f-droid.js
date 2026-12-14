import axios from 'axios';
import { load } from 'cheerio';
import { generateWAMessageFromContent, prepareWAMessageMedia } from "@whiskeysockets/baileys";

const IMAGE_URL = "https://i.postimg.cc/w1hX9VmR/upload-1765388016764.jpg";
const MAX_FILE_SIZE = 250 * 1024 * 1024; // 250 MB

// ============= دالة البحث في F-Droid =============
async function searchFDroid(text) {
  try {
    const url = `https://search.f-droid.org/?q=${encodeURIComponent(text)}&lang=ar`;
    const { data } = await axios.get(url);
    const $ = load(data);
    const results = [];
    
    $('a.package-header').each((_, el) => {
      const link = $(el).attr('href') || null;
      let icon = $(el).find('img.package-icon').attr('src') || null;
      
      // إصلاح مسار الأيقونة
      if (icon && !icon.startsWith('http')) {
        icon = `https://search.f-droid.org${icon}`;
      }
      
      const name = $(el).find('h4.package-name').text().trim() || null;
      const summary = $(el).find('.package-summary').text().trim() || null;
      const license = $(el).find('.package-license').text().trim() || null;
      
      if (name && link) {
        results.push({
          icon,
          name,
          summary,
          license,
          link
        });
      }
    });
    
    return results;
  } catch (error) {
    throw new Error(`فشــل البحـــث: ${error.message}`);
  }
}

// ============= دالة جلب التفاصيل =============
async function getDetail(url) {
  try {
    const { data } = await axios.get(url);
    const $ = load(data);
    
    let icon = $('header.package-header img.package-icon').attr('src') || null;
    
    // إصلاح مسار الأيقونة
    if (icon && !icon.startsWith('http')) {
      // استخراج النطاق من الرابط
      const urlObj = new URL(url);
      icon = `${urlObj.origin}${icon}`;
    }
    
    const name = $('header.package-header .package-name').text().trim() || null;
    const summary = $('header.package-header .package-summary').text().trim() || null;
    const license = $('#license a').text().trim() || null;
    const versions = [];
    
    $('.package-version').each((_, el) => {
      const version = $(el).find('.package-version-header b').text().trim();
      const added = $(el).find('.package-version-header').text().split('Ditambahkan pada')[1]?.trim() || null;
      const requirement = $(el).find('.package-version-requirement').text().trim() || null;
      let download = $(el).find('.package-version-download a[href$=".apk"]').attr('href') || null;
      
      // إصلاح رابط التحميل
      if (download && !download.startsWith('http')) {
        const urlObj = new URL(url);
        download = `${urlObj.origin}${download}`;
      }
      
      const size = $(el).find('.package-version-download').text().trim().match(/([\d.]+\s?(KiB|MiB|GiB))/)?.[0] || null;
      
      if (download) {
        versions.push({ version, added, requirement, download, size });
      }
    });
    
    return {
      icon,
      name,
      summary,
      license,
      versions
    };
  } catch (error) {
    throw new Error(`فشــل جلــب التفاصيـــل: ${error.message}`);
  }
}

// ============= دالة التحميل والإرسال =============
async function downloadAndSend(conn, m, fileInfo) {
  try {
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*بيتحمـــل مــن السيرفـــر...*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);

    const response = await axios.get(fileInfo.download, {
      responseType: 'arraybuffer',
      timeout: 300000, // 5 دقائق
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 14)",
      }
    });

    const buffer = Buffer.from(response.data);
    const actualSize = buffer.length;

    // التحقق من حجم الملف
    if (actualSize > MAX_FILE_SIZE) {
      const mb = (actualSize / (1024 * 1024)).toFixed(2);
      return await m.reply(
        `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الملـــف كبيـــر أوي عــن حــد البـــوت : 250 ميجـــا*\n*⌗╏الحجـــم : ${mb} ميجـــا*\n ${fileInfo.download}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
      );
    }

    // استخراج اسم الملف
    let filename = fileInfo.download.split('/').pop().split('?')[0];
    if (!filename.endsWith('.apk')) {
      filename = `${fileInfo.name || 'app'}_${fileInfo.version || 'v1'}.apk`;
    }

    // إرسال الملف
    await conn.sendMessage(
      m.chat,
      {
        document: buffer,
        fileName: filename,
        mimetype: "application/vnd.android.package-archive",
        caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اتحمـــل بنجـــاح!*\n*⌗╏التطبيـــق : ${fileInfo.name}*\n*⌗╏النسخـــة : ${fileInfo.version}*\n*⌗╏الحجـــم : ${fileInfo.size || ((actualSize / (1024 * 1024)).toFixed(2) + ' MB')}*\n*المصـــدر : f-droid*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
      },
      { quoted: m }
    );
  } catch (error) {
    throw new Error(`فشــل تحميـــل الملـــف: ${error.message}`);
  }
}

// ================= الـ Handler الرئيسي =================
let handler = async (m, { conn, text, usedPrefix, command }) => {
  try {
    // ================= أمر البحث =================
    if (command === "اف" || command === "fdroid") {
      if (!text) {
        return m.reply(
          `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب اســم التطبيـــق بعــد الأمـــر*\n*⌗╏ᥱxᥲmρᥣᥱ : ${usedPrefix}تطبيـــق 𝗍ᥱꭇmᥙx*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        );
      }

      await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏بيـــدور علــى : ${text} فــي f-droid...*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
      const results = await searchFDroid(text);

      if (!results || results.length === 0) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش نتايـــج.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      // حفظ النتائج في الذاكرة العالمية
      global.fdroidResults = results.slice(0, 15); // أول 15 نتيجة

      // إنشاء صفوف الأزرار
      const rows = global.fdroidResults.map((r, idx) => ({
        header: `نتيجـــة رقــم: [${idx + 1}]`,
        title: `${r.name}`,
        description: r.summary ? (r.summary.substring(0, 80) + "...") : (r.license ? `الترخيص: ${r.license}` : "دوس للتفاصيل"),
        id: `${usedPrefix}اختيار-تطبيق ${idx + 1}`,
      }));

      const caption = ` *نتائـــج البحـــث عــن:* ${text}\n *عــدد النتائـــج:* ${global.fdroidResults.length}\n\n*⬇️ اختـــر تطبيقـــاً لعـــرض التفاصيـــل والتحميـــل:*`;

      // إنشاء رسالة تفاعلية مع صورة
      const mediaMessage = await prepareWAMessageMedia(
        { image: { url: IMAGE_URL } },
        { upload: conn.waUploadToServer }
      );

      const msg = generateWAMessageFromContent(
        m.chat,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                body: { text: caption },
                footer: { text: "بــوت 𝖿-droid - تطبيقـــات مفتوحـــة المصـــدر" },
                header: {
                  hasMediaAttachment: true,
                  imageMessage: mediaMessage.imageMessage,
                },
                nativeFlowMessage: {
                  buttons: [
                    {
                      name: "single_select",
                      buttonParamsJson: JSON.stringify({
                        title: "نتايـــج 𝖿-droid",
                        sections: [
                          {
                            title: "نتايج البحث",
                            highlight_label: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*",
                            rows,
                          },
                        ],
                      }),
                    },
                  ],
                },
              },
            },
          },
        },
        { userJid: conn.user.jid, quoted: m }
      );

      await conn.relayMessage(m.chat, msg.message, {
        messageId: msg.key?.id || msg.messageId,
      });
      return;
    }

    // ================= أمر اختيار النتيجة =================
    if (command === "اختيار-تطبيق") {
      if (!text) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكـــتب رقـــم النتيجـــة. مثـــال : اختيـــار-تطبيـــق 𝟏*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      const choice = parseInt(text);
      if (isNaN(choice)) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب رقــم صــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      if (!global.fdroidResults || choice < 1 || choice > global.fdroidResults.length) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏النتيجـــة المختـــارة مــش موجـــودة. ابحـــث تانـــي.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      const selected = global.fdroidResults[choice - 1];
      await m.reply(
        `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏المختـــار : ${selected.name}*\n*⌗╏بيجيـــب التفاصيـــل والنســـخ...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
      );

      // جلب تفاصيل التطبيق
      const details = await getDetail(selected.link);

      if (!details || !details.versions || details.versions.length === 0) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش نســخ متاحـــة للتحميـــل.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      // حفظ التفاصيل في الذاكرة
      global.fdroidSelected = {
        ...selected,
        ...details
      };

      // إنشاء صفوف الإصدارات
      const versionRows = details.versions.slice(0, 10).map((v, idx) => ({
        header: `الإصدار ${v.version}`,
        title: v.version,
        description: `${v.size || 'الحجــم مش محدد'} | ${v.requirement || 'المتطلبات مش محددة'}`,
        id: `${usedPrefix}تحميل-تطبيق ${idx + 1}`,
      }));

      let caption = ` *${details.name}*\n\n`;
      if (details.summary) caption += ` ${details.summary}\n\n`;
      if (details.license) caption += `️ الترخيص: ${details.license}\n\n`;
      caption += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏النســـخ المتاحـــة : ${details.versions.length}*\n\n*⌗╏اختـــار نسخـــة تحملهـــا*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

      // إنشاء رسالة تفاعلية مع أيقونة التطبيق
      const appImage = details.icon || IMAGE_URL;
      const mediaMessage = await prepareWAMessageMedia(
        { image: { url: appImage } },
        { upload: conn.waUploadToServer }
      );

      const msg = generateWAMessageFromContent(
        m.chat,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                body: { text: caption },
                footer: { text: "بــوت 𝖿-droid - اختـــار النسخـــة المناسبـــة" },
                header: {
                  hasMediaAttachment: true,
                  imageMessage: mediaMessage.imageMessage,
                },
                nativeFlowMessage: {
                  buttons: [
                    {
                      name: "single_select",
                      buttonParamsJson: JSON.stringify({
                        title: "اختار النسخة",
                        sections: [
                          {
                            title: "النسخ المتاحة",
                            highlight_label: details.name,
                            rows: versionRows,
                          },
                        ],
                      }),
                    },
                  ],
                },
              },
            },
          },
        },
        { userJid: conn.user.jid, quoted: m }
      );

      await conn.relayMessage(m.chat, msg.message, {
        messageId: msg.key?.id || msg.messageId,
      });
      return;
    }

    // ================= أمر التحميل =================
    if (command === "تحميل-تطبيق" || command === "download-apk") {
      if (!text) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكـــتب رقـــم الإصـــدار. مثـــال : تحميـــل-تطبيـــق 𝟏*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      const choice = parseInt(text);
      if (isNaN(choice)) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب رقــم صــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      if (!global.fdroidSelected || !global.fdroidSelected.versions) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش تطبيـــق مختـــار. ابحـــث واختـــار تطبيـــق الـــأول.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      if (choice < 1 || choice > global.fdroidSelected.versions.length) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏رقــم النسخـــة غلــط.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      const selectedVersion = global.fdroidSelected.versions[choice - 1];

      await m.reply(
        `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏النسخـــة المختـــارة : ${selectedVersion.version}*\n*⌗╏الحجـــم : ${selectedVersion.size || 'Unspecified'}*\n\n*⌗╏بيحمـــل وبيبعـــت...*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
      );

      // تحميل وإرسال الملف
      await downloadAndSend(conn, m, {
        name: global.fdroidSelected.name,
        version: selectedVersion.version,
        size: selectedVersion.size,
        download: selectedVersion.download
      });
      return;
    }

    // ================= أمر التحميل المباشر =================
    if (command === "تحميل-apk" || command === "dl-apk") {
      if (!text) {
        return m.reply(
          `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب لينـــك التحميـــل المباشـــر لملـــف الـAPK*\n*⌗╏ᥱxᥲmρᥣᥱ : ${usedPrefix}${command} https://f-droid.org/repo/com.termux_118.apk*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        );
      }

      let fileUrl = text.trim();
      if (!fileUrl.startsWith("http://") && !fileUrl.startsWith("https://")) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب لينـــك صــح يبـــدأ بـ http:// أو https:*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      if (!fileUrl.endsWith('.apk')) {
        return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اللينـــك لـــازم ينتهـــي بـ .apk*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
      }

      await downloadAndSend(conn, m, {
        name: 'التطبيق',
        version: 'مش محدد',
        size: null,
        download: fileUrl
      });
      return;
    }
  } catch (e) {
    console.error("خطأ في معالج f-droid:", e);
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏فــي حاجـــة غلــط حصلـــت*\n*⌗╏${e.message || "خطأ مش معروف"}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }
};

handler.help = [
  "تطبيـــق <اســـم التطبيـــق> - ابحـــث فـــي f-droid",
  "اختيـــار-تطبيـــق <الرقـــم> - اختـــار مـــن نتايـــج البحـــث",
  "تحميـــل-تطبيـــق <الرقـــم> - حمّـــل إصـــدار معيـــن",
  "تحميـــل-ᥲρƙ <الرابـــط> - حمّـــل مـــن رابـــط مباشـــر",
];
handler.tags = ["downloader", "tools", "apps"];
handler.command = ["اف", "fdroid", "اختيار-تطبيق", "تحميل-تطبيق", "download-apk", "تحميل-apk", "dl-apk"];
handler.register = false;

export default handler;