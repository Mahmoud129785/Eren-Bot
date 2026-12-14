import fs from 'fs';
import path from 'path';

let handler = async (m, { text }) => {
  if (!text) {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب اســم المكتبـــة*\n*⌗╏مثـــال*\n*⌗╏.ᥲժժρƙ𝗀 ᥲx𝗂᥆𐑈*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
  }

  const pkgPath = path.join(process.cwd(), 'package.json');

  if (!fs.existsSync(pkgPath)) {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ملــف package.json مــش موجـــود*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
  }

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مشكلـــة فــي قرايـــا package.json*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯');
  }

  if (!pkg.dependencies) pkg.dependencies = {};

  const [name, version] = text.split(' ');
  const finalVersion = version || 'latest';

  if (pkg.dependencies[name]) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*المكتبـــة موجـــودة بالفعـــل*\n${name}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }

  pkg.dependencies[name] = finalVersion;

  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

  m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*المكتبـــة اتضافـــت فــي package.json بــس*\n*⌗╏${name}: ${finalVersion}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
};

handler.help = ['addpkg <package> [version]'];
handler.tags = ['owner','section10'];
handler.command = /^ثبت$/i;
handler.owner = true;

handler.execOwner = true
export default handler;