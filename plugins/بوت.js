// .بوت : two floating buttons (menu / dev) using ButtonV2 from core/NIXCODE.js
import { ButtonV2 } from '../core/NIXCODE.js'

const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'

let handler = async (m, { conn }) => {
  const body = `${TOP}\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n${TOP}\n*البـــوت شــغّــال وجاهـــز*\n*حــول الـــأزرار اللـــي تحــت*\n${TOP}`
  try {
    await new ButtonV2(conn)
      .setTitle('> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*')
      .setSubtitle('ȷ᥆һᥲᥒ')
      .setBody(body)
      .setFooter(FOOT)
      .setThumbnail(KBUF(6))
      .addButton('menu', '.اوامر')
      .addButton('dev', '.المطور')
      .send(m.chat, { quoted: m })
  } catch (e) {
    console.error('[بوت] buttons failed:', e?.message)
    await conn.sendMessage(m.chat, { text: `${body}\n*⌗╏.اوامر*\n*⌗╏.المطور*\n${TOP}` }, { quoted: m })
  }
}

handler.help = ['بوت']
handler.tags = ['main']
handler.command = ['بوت']
export default handler
