import fetch from 'node-fetch';
import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys';

const handler = async (m, { conn, text, usedPrefix, command }) => {

    let fakecontact = {
        key: { participants: '0@s.whatsapp.net', remoteJid: 'status@broadcast', fromMe: false, id: 'WHATSAPP-BUSINESS' },
        message: { contactMessage: { vcard: `BEGIN:VCARD\nVERSION:3.0\nN:WhatsApp;;Business;;\nFN:واتســـاب للأعمـــال\nitem1.TEL;waid=${m.sender.split('@')[0]}:${m.sender.split('@')[0]}\nitem1.X-ABLabel: جهــة الاتصـــال\nEND:VCARD` } },
        participant: '0@s.whatsapp.net'
    };

    if (command.match(/^(بحث_كتاب|كتب)$/i)) {

        if (!text) {
            return conn.sendMessage(m.chat, {
                text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تكتـــب اســم الكتـــاب عشـــان تبحـــث*\n\n*⌗╏مثـــال*\n*⌗╏${usedPrefix}بحــث_كتـــاب الروايـــات العربيـــة*\n*⌗╏${usedPrefix}كتب علــم النفـــس*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
            }, { quoted: fakecontact });
        }

        await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*بــدوّر علــى كتــب...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });

        try {
            const searchResults = await searchBooks(text);

            if (!searchResults || searchResults.length === 0) {
                return conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏مفيـــش كتب عــن : ${text}*\n\n*جــرب كلمـــات بحــث تانيـــة.*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: fakecontact });
            }

            let profilePictureUrl;
            try { profilePictureUrl = await conn.profilePictureUrl(m.sender, 'image'); } 
            catch { profilePictureUrl = 'https://i.imgur.com/3fUa5ja.png'; }
            const profileImage = await prepareWAMessageMedia({ image: { url: profilePictureUrl } }, { upload: conn.waUploadToServer });

            const bookRows = searchResults.slice(0, 20).map(book => ({
                header: '',
                title: `${book.title.substring(0, 45)}${book.title.length > 45 ? '...' : ''}`,
                id: `.تحميل_كتاب ${book.identifier}`,
                description: `️ ${book.author || 'ᥙᥒƙᥒ᥆ᥕᥒ'} •  ${book.format || 'PDF'}`
            }));

            const bookInfo = `
*نتايـــج بحــث الكتـــب*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏بحــث عــن : ${text}*
*⌗╏عــدد النتايـــج : ${searchResults.length} كتـــاب*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*الكتـــب المتاحـــة*
${searchResults.slice(0, 20).map((b,i)=>`\n*⌗╏${i+1}. ${b.title}*\n*⌗╏المؤلـــف : ${b.author || 'Unknown'}*\n*⌗╏𝖿᥆ꭇmᥲ𝗍 : ${b.format || 'PDF'}*`).join('\n')}
${searchResults.length > 20 ? `\n... و ${searchResults.length-20} كتب أخـــرى` : ''}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`;

            const msg = generateWAMessageFromContent(m.chat, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: {
                            body: { text: bookInfo },
                            footer: { text: 'واتساب للأعمال • مكتبة الكتب' },
                            header: { title: ` البحـــث عــن الكتـــب • ${m.pushName || 'قارئ'}`, hasMediaAttachment: true, imageMessage: profileImage.imageMessage },
                            nativeFlowMessage: {
                                buttons: [
                                    {
                                        name: 'single_select',
                                        buttonParamsJson: JSON.stringify({
                                            title: ' قائمة الكتب',
                                            sections: [{ title: `نتائـــج البحـــث: ${text}`, highlight_label: '', rows: bookRows }]
                                        })
                                    }
                                ]
                            }
                        }
                    }
                }
            }, { userJid: conn.user.jid, quoted: fakecontact });

            await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
            await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });

        } catch (error) {
            console.error(error);
            await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصــل خطــأ أثنـــاء البحـــث.*\n*⌗╏جــرب تانـــي بعديـــن*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });
        }
    }

    if (command.match(/^(تحميل_كتاب|تنزيل_كتاب)$/i)) {
        const bookId = text;
        if (!bookId) {
            return conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تحـــدد الـ ID بتـــاع الكتـــاب*\n\n*⌗╏مثـــال*\n*⌗╏.تحميل_كتـــاب معـــرف_الكتـــاب*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });
        }

        await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*بحــمّــل الكتـــاب...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });

        try {
            const bookData = await downloadBook(bookId);
            if (!bookData || !bookData.downloadUrl) {
                return conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*معرفتـــش أحــمّــل الكتـــاب ده*\n*اللينـــك يمكـــن يكـــون مــش متـــاح*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });
            }

            await conn.sendMessage(m.chat, {
                document: { url: bookData.downloadUrl },
                fileName: `${bookData.title}.pdf`,
                mimetype: 'application/pdf',
                caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n* ${bookData.title}*\n*⌗╏المؤلـــف : ${bookData.author || 'Unknown'}*\n*⌗╏السنـــة : ${bookData.year || 'Unknown'}*\n*⌗╏𝖿᥆ꭇmᥲ𝗍 : ${bookData.format || 'PDF'}*\n*⌗╏الحجـــم : ${bookData.size || 'unknown'}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
            }, { quoted: fakecontact });

            await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });

        } catch (error) {
            console.error(error);
            await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وقــت التحميـــل*\n*جــرب كتـــاب تانـــي*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: fakecontact });
        }
    }
};

// دوال مساعدة
async function searchBooks(query) {
    try {
        const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}+AND+mediatype:texts&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=format&sort[]=downloads+desc&rows=50&page=1&output=json`;
        const response = await fetch(url);
        const data = await response.json();
        if (!data.response?.docs) return [];

        return data.response.docs.map(book => ({
            identifier: book.identifier,
            title: Array.isArray(book.title) ? book.title[0] : book.title || 'ᥙᥒ𝗍𝗂𝗍ᥣᥱժ',
            author: Array.isArray(book.creator) ? book.creator[0] : book.creator || 'ᥙᥒƙᥒ᥆ᥕᥒ',
            year: Array.isArray(book.year) ? book.year[0] : book.year || 'ᥙᥒƙᥒ᥆ᥕᥒ',
            format: Array.isArray(book.format) ? book.format[0] : book.format || 'PDF',
            link: `https://archive.org/details/${book.identifier}`
        })).filter(b => b.title && b.title.length > 1);
    } catch (error) {
        console.error('Search error:', error);
        return [];
    }
}

async function downloadBook(bookId) {
    try {
        const url = `https://archive.org/metadata/${bookId}`;
        const response = await fetch(url);
        const data = await response.json();
        if (!data?.files) return null;

        const pdfFile = data.files.find(f => f.format === 'PDF' || f.name.endsWith('.pdf'));
        const textFile = !pdfFile && data.files.find(f => f.name.endsWith('.epub') || f.name.endsWith('.mobi') || f.name.endsWith('.txt'));
        const file = pdfFile || textFile;
        if (!file) return null;

        const title = data.metadata?.title ? (Array.isArray(data.metadata.title) ? data.metadata.title[0] : data.metadata.title) : 'ᥙᥒ𝗍𝗂𝗍ᥣᥱժ';
        const author = data.metadata?.creator ? (Array.isArray(data.metadata.creator) ? data.metadata.creator[0] : data.metadata.creator) : 'ᥙᥒƙᥒ᥆ᥕᥒ';
        const year = data.metadata?.year ? (Array.isArray(data.metadata.year) ? data.metadata.year[0] : data.metadata.year) : 'ᥙᥒƙᥒ᥆ᥕᥒ';

        return {
            title: cleanText(title),
            author: cleanText(author),
            year,
            format: file.format || file.name.split('.').pop().toUpperCase(),
            size: file.size ? (file.size / 1024 / 1024).toFixed(2) + ' MB' : 'ᥙᥒƙᥒ᥆ᥕᥒ',
            downloadUrl: `https://archive.org/download/${bookId}/${file.name}`
        };
    } catch (error) {
        console.error('Download error:', error);
        return null;
    }
}

function cleanText(text) {
    if (!text) return text;
    return text.replace(/[^\w\u0600-\u06FF\s-.,!?()]/g, '').replace(/\s+/g, ' ').trim();
}

handler.help = ['بحث_كتاب', 'تحميل_كتاب'];
handler.tags = ['download'];
handler.command = /^(بحث_كتاب|كتب|تحميل_كتاب|تنزيل_كتاب)$/i;

export default handler;