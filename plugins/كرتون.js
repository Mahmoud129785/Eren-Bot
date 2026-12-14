import "../core/uploadImage.js";
import { Jimp } from "jimp";
const _JIMP_JPEG = 'image/jpeg'
const _jget = async (img) => (typeof img.getBuffer === 'function' ? await img.getBuffer(_JIMP_JPEG) : await img.getBufferAsync(_JIMP_JPEG))

let handler = async (m, { conn }) => {
  let q = m.quoted ? m.quoted : m;
  let mime = (q.msg || q).mimetype || "";
  if (!/image/g.test(mime)) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ابعـــت صـــورة أو اعمـــل ريبلـــاي علــى صـــورة.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");

  let img = await q.download();
  let image = await Jimp.read(img);

  image.posterize(6).contrast(0.3).color([{ apply: "desaturate", params: [30] }]);

  let out = await _jget(image);
  conn.sendFile(m.chat, out, "anime.jpg", "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الصـــورة اتحـــوّلــت لرســـم مانجـــا/كرتــون*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m);
};

handler.command = ["كرتون"];
export default handler;