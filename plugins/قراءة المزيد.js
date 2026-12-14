function handler(m, { conn, text }) {
  if (!text) {
    return conn.sendMessage(m.chat, { text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اكتـــب النـــص اللـــي عايـــز تخــبّــي جــزء منــه.*\n\n*⌗╏مثـــال*\n*⌗╏.المزيد هــذا الجـــزء ظاهـــر | وهـــذا الجـــزء مخفـــي*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯" }, { quoted: m });
  }

  let [visible, hidden] = text.split("|");
  if (!hidden) {
    return conn.sendMessage(m.chat, { text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏لـــازم تستخـــدم الرمـــز | للفصـــل بيــن الجـــزء الظاهـــر والمخفـــي.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯" }, { quoted: m });
  }

  let more = String.fromCharCode(8206).repeat(4001); // كود readmore
  conn.sendMessage(m.chat, { text: `${visible}\n${more}\n${hidden}` }, { quoted: m });
}

handler.help = ['readmore'];
handler.tags = ['tools'];
handler.command = ['المزيد', 'قراءةالمزيد'];

export default handler;