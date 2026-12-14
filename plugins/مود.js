import fetch from "node-fetch";
import * as cheerio from "cheerio";
import "fs";
import { generateWAMessageFromContent, prepareWAMessageMedia } from "@whiskeysockets/baileys";

const IMAGE_URL = "https://i.postimg.cc/w1hX9VmR/upload-1765388016764.jpg";
const MAX_SEND_BYTES = 250 * 1024 * 1024; // 250 MB
const SITE_BASE = 'https://traidmode.com';
const LINE = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';
const FOOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*';

const EXCLUDE_PATH_PREFIXES = [
  '/', '/blog', '/f-a-q', '/faq', '/contact', '/about',
  '/category', '/tag', '/page', '/author', '/sitemap',
  '/privacy', '/terms', '/archive', '/login', '/register'
];
const EXCLUDE_TITLE_KEYWORDS = [
  'home', 'الرئيسية', 'blog', 'faq', 'contact', 'about', 'privacy', 'terms', 'category', 'tag'
];

// ------------------- دوال البحث والاستخراج -------------------
async function searchTraidMode(query) {
  try {
    const searchUrl = `${SITE_BASE}/?s=${encodeURIComponent(query)}`;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0.7339.207 Mobile Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'ar,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
      'Referer': SITE_BASE,
      'Connection': 'keep-alive'
    };

    const response = await fetch(searchUrl, { headers, redirect: 'follow', timeout: 15000 });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    const html = await response.text();
    const $ = cheerio.load(html);

    const results = [];

    $('.post, article, .search-result, .app-item').each((i, elem) => {
      const $elem = $(elem);
      const link = $elem.find('a').first();
      const rawHref = link.attr('href') || '';
      const titleRaw = link.attr('title') || link.text() || $elem.find('h2, h3, .title, .post-title').first().text();
      const description = $elem.find('.excerpt, .description, p').first().text().trim();

      const resolved = resolveAndFilter(rawHref, titleRaw);
      if (!resolved) return;

      const { url, title } = resolved;
      results.push({ title, url, description: description || '' });
    });

    if (results.length === 0) {
      $('a').each((i, elem) => {
        const $a = $(elem);
        const href = $a.attr('href') || '';
        const titleRaw = $a.attr('title') || $a.text().trim();
        const resolved = resolveAndFilter(href, titleRaw);
        if (!resolved) return;
        if (!results.find(r => r.url === resolved.url)) {
          results.push({ title: resolved.title, url: resolved.url, description: '' });
        }
      });
    }

    return results.slice(0, 10);
  } catch (error) {
    throw new Error(`فشــل البحـــث: ${error.message}`);
  }
}

function resolveAndFilter(href, titleRaw) {
  try {
    if (!href || href === '#' || href.trim().length === 0) return null;
    let resolvedUrl;
    try {
      resolvedUrl = new URL(href, SITE_BASE).toString();
    } catch { return null; }

    const urlObj = new URL(resolvedUrl);
    const pathname = urlObj.pathname.replace(/\/+$/, '');
    const title = (titleRaw || '').toString().trim();

    const lowerPath = pathname.toLowerCase();
    for (const prefix of EXCLUDE_PATH_PREFIXES) {
      if (prefix === '/' && (lowerPath === '' || lowerPath === '/')) return null;
      if (prefix !== '/' && lowerPath.startsWith(prefix)) return null;
    }

    const lowerTitle = title.toLowerCase();
    for (const kw of EXCLUDE_TITLE_KEYWORDS) {
      if (lowerTitle.includes(kw)) return null;
    }

    if (lowerPath.includes('/?s=') || lowerPath.includes('/page/') || lowerPath.includes('/tag/') || lowerPath.includes('/category/')) {
      return null;
    }

    if (urlObj.hostname && !urlObj.hostname.includes('traidmode.com') && !urlObj.pathname.toLowerCase().includes('.apk')) {
      return null;
    }

    const finalUrl = resolvedUrl;
    const finalTitle = title || finalUrl.split('/').pop().split('?')[0] || finalUrl;

    return { url: finalUrl, title: finalTitle.replace(/\s+/g, ' ').trim() };
  } catch {
    return null;
  }
}

async function getDirectDownloadLink(pageUrl) {
  try {
    let url = pageUrl;
    if (!url.includes('/download')) url = url.endsWith('/') ? `${url}download/` : `${url}/download/`;

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 14)',
      'Accept': 'text/html,application/xhtml+xml',
      'Referer': SITE_BASE
    };

    const response = await fetch(url, { headers, redirect: 'follow', timeout: 15000 });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    const html = await response.text();
    const $ = cheerio.load(html);

    let getLink = null;
    $('a').each((i, elem) => {
      const href = $(elem).attr('href');
      if (href && href.includes('/get/?urls=')) {
        getLink = href.startsWith('http') ? href : `${SITE_BASE}${href}`;
        return false;
      }
      if (href && href.endsWith('.apk')) {
        getLink = href.startsWith('http') ? href : href;
        return false;
      }
    });

    if (getLink) {
      if (getLink.includes('/get/?urls=')) return extractFromGetUrl(getLink);
      return { url: getLink, filename: getLink.split('/').pop().split('?')[0], source: 'traidmode' };
    }

    throw new Error("مفيش رابــط تحــميل في الصفحــة");
  } catch (error) {
    throw new Error(`فشــل استخـــراج الرابـــط: ${error.message}`);
  }
}

function extractFromGetUrl(getUrl) {
  try {
    const urlObj = new URL(getUrl);
    const directUrl = urlObj.searchParams.get('urls');
    const filename = urlObj.searchParams.get('names');
    if (!directUrl) throw new Error('مفيش رابــط تحــميل في بــاراميترات الرابــط');
    return {
      url: directUrl,
      filename: filename ? decodeURIComponent(filename) : directUrl.split('/').pop().split('?')[0],
      source: 'traidmode'
    };
  } catch (error) {
    throw new Error(`خطــأ فــي تحليـــل رابـــط Get: ${error.message}`);
  }
}

async function downloadAndSend(conn, m, fileInfo) {
  try {
    const headers = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14)', 'Accept': '*/*', 'Connection': 'Keep-Alive' };

    let fileSize = 0;
    try {
      const headResponse = await fetch(fileInfo.url, { method: 'HEAD', headers, timeout: 10000 });
      if (headResponse.ok) fileSize = parseInt(headResponse.headers.get('content-length') || '0');
    } catch {}

    if (fileSize && fileSize > MAX_SEND_BYTES) {
      const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);
      return await m.reply(`${LINE}\n*⌗╏ الملـــف كبيـــر عــن الحـــد*\n\n*⌗╏الحجـــم : ${fileSizeMB} MB*\n*⌗╏أقصـــى حجــم للبـــوت : 250 MB*\n*⌗╏⭑݂ الرابـــط : ${fileInfo.url}*\n${FOOT}\n${LINE}`);
    }

    await m.reply(`${LINE}\n*⌗╏ جــاري التحــميل مــن المــصدر...*\n${FOOT}\n${LINE}`);

    const response = await fetch(fileInfo.url, { headers, timeout: 300000 });
    if (!response.ok) throw new Error(`فشــل التحــميل: ${response.status}`);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const actualSize = buffer.length;

    if (actualSize > MAX_SEND_BYTES) {
      const mb = (actualSize / (1024 * 1024)).toFixed(2);
      return await m.reply(`${LINE}\n*⌗╏️ الملـــف بعــد التحميـــل حجمـــه ${mb} MB*\n*⌗╏أكبـــر مــن الحـــد المسمـــوح (250 MB)*\n*⌗╏⭑݂ الرابـــط : ${fileInfo.url}*\n${FOOT}\n${LINE}`);
    }

    const filename = fileInfo.filename || fileInfo.url.split('/').pop().split('?')[0] || `file.apk`;

    await conn.sendMessage(
      m.chat,
      {
        document: buffer,
        fileName: filename,
        mimetype: 'application/vnd.android.package-archive',
        caption: `${LINE}\n*⌗╏ تــم التحميـــل بنجـــاح*\n\n*⌗╏اســم الملـــف : ${filename}*\n*⌗╏الحجـــم : ${(actualSize / (1024 * 1024)).toFixed(2)} MB*\n*⌗╏المصـــدر : TraidMode*\n${FOOT}\n${LINE}`
      },
      { quoted: m }
    );
  } catch (error) {
    throw new Error(`فشــل تحميـــل الملـــف: ${error.message}`);
  }
}

// ------------------- الـ handler الرئيسي -------------------
let handler = async (m, { conn, text, usedPrefix, command }) => {
  try {
    if (command === 'مود') {
      if (!text) return m.reply(`${LINE}\n*⌗╏ البحـــث فــي TraidMode*\n\n*⌗╏᭗ طريقـــة الاستخـــدام*\n*⌗╏${usedPrefix + command} اســم التطبيـــق*\n\n*⌗╏⭑݂ مثـــال : ${usedPrefix}مود whatsapp*\n${FOOT}\n${LINE}`);

      await m.reply(`${LINE}\n*⌗╏᭗ جـــاري البحـــث عــن : ${text}*\n${FOOT}\n${LINE}`);
      const results = await searchTraidMode(text);

      if (!results || results.length === 0) return m.reply(`${LINE}\n*⌗╏️ مفيش نتــائج للبــحث ده*\n${FOOT}\n${LINE}`);

      global.traidResults = results;

      const rows = results.map((r, idx) => ({
        header: `نتيجـــة رقــم : [${idx + 1}]`,
        title: `${r.title}`,
        description: r.description ? (r.description.substring(0, 80) + '...') : '',
        id: `${usedPrefix}اختيار-مود ${idx + 1}`
      }));

      const caption = `*نتائـــج البحـــث عــن :* ${text}\n*اختـــار نتيجـــة عشـــان يبـــدأ التحميـــل:*`;
      const mediaMessage = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: conn.waUploadToServer });
      const msg = generateWAMessageFromContent(m.chat, {
        viewOnceMessage: { message: { interactiveMessage: { body: { text: caption }, footer: { text: "⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷" }, header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage }, nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: '*⌗╏ نتــائج TraidMode*', sections: [{ title: 'النتــائج', highlight_label: "⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷", rows }] }) }] } } } }
      }, { userJid: conn.user.jid, quoted: m });
      await conn.relayMessage(m.chat, msg.message, { messageId: msg.key?.id || msg.messageId });
      return;
    }

    if (command === 'اختيار-مود') {
      if (!text) return m.reply(`${LINE}\n*⌗╏ اختيـــار نتيجـــة*\n\n*⌗╏اكتـــب رقــم النتيجـــة*\n*⌗╏⭑݂ مثـــال : ${usedPrefix}اختيـــار-مود 1*\n${FOOT}\n${LINE}`);
      const choice = parseInt(text);
      if (isNaN(choice)) return m.reply(`${LINE}\n*⌗╏ اكتب رقم صحيــح*\n${FOOT}\n${LINE}`);
      if (!global.traidResults || choice < 1 || choice > global.traidResults.length) return m.reply(`${LINE}\n*⌗╏ النتيــجة المختــارة مش مــوجودة*\n*⌗╏⭑݂ اعمــل بحث جــديد الأول*\n${FOOT}\n${LINE}`);

      const selected = global.traidResults[choice - 1];
      await m.reply(`${LINE}\n*⌗╏المختــار : ${selected.title}*\n*⌗╏᭗ جــاري استخــراج رابــط التحــميل...*\n${FOOT}\n${LINE}`);

      const directLink = await getDirectDownloadLink(selected.url);
      if (!directLink || !directLink.url) return m.reply(`${LINE}\n*⌗╏ مقــدرناش نستخــرج رابــط التحــميل المباشــر*\n${FOOT}\n${LINE}`);

      await m.reply(`${LINE}\n*⌗╏ تــم استخـــراج الرابـــط*\n\n*⌗╏الملـــف : ${directLink.filename || 'ملف'}*\n*⌗╏الرابـــط : ${directLink.url}*\n\n*⌗╏⭑݂ لــو الحجـــم أكتـــر مــن 250 MB هيتبعتلـــك الرابـــط بــس*\n${FOOT}\n${LINE}`);
      await downloadAndSend(conn, m, directLink);
      return;
    }

  } catch (e) {
    console.error("مشكلــة في هاندلــر traidmode:", e);
    return m.reply(`${LINE}\n*⌗╏ حصــل خطــأ*\n*⌗╏${e.message || 'خطأ غير معــروف'}*\n${FOOT}\n${LINE}`);
  }
};

handler.help = ["مود <اســم التطبيــق> — بحــث وتحــميل مــن TraidMode"];
handler.tags = ["downloader", "tools"];
handler.command = ['مود', 'اختيار-مود'];
handler.register = false;

export default handler;