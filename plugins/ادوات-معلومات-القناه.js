let handler = async (m, { conn, args, command }) => {
    if (!args[0]) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اكتـــب لينـــك القنـــاة صــح!*\n*⌗╏ᥙ᥉ᥱ : `.معلومات-القنـــاة <ᥴһᥲᥒᥒᥱᥣ_ᥣ𝗂ᥒƙ>`*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

    let match = args[0].match(/whatsapp\.com\/channel\/([\w-]+)/);
    if (!match) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة! اتأكـــد إن اللينـــك صــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

    let inviteId = match[1];

    try {
        let raw = await conn.newsletterMetadata("invite", inviteId);
        const tm = raw?.thread_metadata || {}
        const clean = (t) => String(t ?? '').replace(/\*/g, '').replace(/\s*\n\s*/g, ' ').trim()
        const desc = clean(tm.description?.text ?? tm.description)
        let metadata = raw && raw.id ? {
            id: raw.id,
            name: clean(tm.name?.text ?? tm.name ?? raw.name),
            subscribers: Number(tm.subscribers_count ?? raw.subscribers ?? 0),
            creation_time: Number(tm.creation_time ?? raw.creation_time ?? 0),
            description: desc.length > 400 ? desc.slice(0, 400) + '…' : desc,
            preview: tm.preview?.direct_path || (typeof raw.preview === 'string' ? raw.preview : '')
        } : null
        if (!metadata || !metadata.id) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*معرفنـــاش نجيـــب بيانـــات القنـــاة. اتأكـــد مــن اللينـــك أو جــرب بعديـــن.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

        let caption = `*معلومـــات القنـــاة*\n\n*⌗╏𝗂ժ : ${metadata.id}*\n*⌗╏الاســـم : ${metadata.name}*\n*⌗╏᥉ᥙᑲ᥉ᥴꭇ𝗂ᑲᥱꭇ𐑈 : ${metadata.subscribers?.toLocaleString() || 'Unknown'}*\n*⌗╏تاريـــخ الإنشـــاء : ${metadata.creation_time ? new Date(metadata.creation_time * 1000).toLocaleString('en-US') : 'Unknown'}*\n*⌗╏الوصـــف : ${metadata.description || 'No description.'}*`;

        if (metadata.preview) {
            await conn.sendMessage(m.chat, { 
                image: { url: "https://pps.whatsapp.net" + metadata.preview }, 
                caption: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${caption}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
            });
        } else {
            m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${caption}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
        }
    } catch (error) {
        console.error("Error:", error);
        m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة! يمكـــن اللينـــك مــش صــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
    }
};

handler.help = ["معلومات-القناة", "معلومات-القناه", "cinfo", "channelinfo", "ci"];
handler.tags = ["info"];
handler.command = ["معلومات-القناة", "معلومات-القناه", "cinfo", "channelinfo", "ci"];
handler.owner = true;

export default handler;