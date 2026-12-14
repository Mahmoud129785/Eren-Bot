const handler = async (m, { text, conn }) => {
  if (!text) {
    return conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*ابعـــت لينـــك الصفحـــة أو الموقـــع مــع الأمـــر*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
  }

  const screenshotUrl = `https://image.thum.io/get/fullpage/${text}`;
  const loadingMessage = await conn.sendMessage(m.chat, { text: '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اتفـــرج علــى الشاشـــة gg*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯' }, { quoted: m });

 try {
  // إضافة تأخير قبل إرسال رسالة الصورة (مثلاً 5 ثواني)
  setTimeout(async () => {

 await conn.sendMessage(m.chat, { image: { url: screenshotUrl }, mimetype: 'image/png', fileName: 'screen.png' }, { quoted: m });

  }, 5000); // 5000 ميلي ثانية = 5 ثواني

 } catch (error) {
      await conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*حصلـــت مشكلـــة وإحنـــا بنجيـــب الصـــورة. جــرب تانـــي.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` }, { quoted: m });
    }
};

handler.command = /^(screen|سكرين)$/i;
export default handler;