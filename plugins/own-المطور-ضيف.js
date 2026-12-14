import fs from 'fs';
const handler = async (m, {text, usedPrefix, command}) => {
  if (!text) return m.reply(`اكتب اسم البلوجن ورد على رسالة فيها الكود: ${usedPrefix || '.'}${command || 'ضيف'} example`);
  if (!m.quoted?.text) return m.reply(`رد على رسالة فيها كود البلوجن.`);
  const path = `plugins/${text}.js`;
  await fs.writeFileSync(path, m.quoted.text);
  m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏اتحفـــظ فــي ${path}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
};
handler.help = ['saveplugin'].map((v) => v + ' <nombre>');
handler.tags = ['owner','section10'];
handler.command = ['ضيف'];
handler.owner = true;

handler.execOwner = true
export default handler;