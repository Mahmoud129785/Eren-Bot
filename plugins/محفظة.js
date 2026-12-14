let handler = async (m, {conn, usedPrefix}) => {
  let more = String.fromCharCode(8206);
  let done = '🪽';
  m.react(done);
  
	let who = m.quoted ? m.quoted.sender : m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.fromMe ? conn.user.jid : m.sender
    let user = global.db.data.users[who]

    let username = conn.getName(who)
    if (!(who in global.db.data.users)) global.db.data.users[who] = { credit: 0, money: 0, exp: 0, level: 0 }
    conn.reply(m.chat, `*⌗╏ 🪽 مــــحــــفــــظــــة*
*🪽 ‣ | ${username}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*┇▢〉🪽‣ ذهـــب: _${user.credit}_*
*┇▢〉🪽‣ نـــقـــود: _${user.money}_*
*┇▢〉🪽‣ الـــخـــبـــرة: _${user.exp}_*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *إستخدم امر [ .بنك ] للإستطلاع على البنك الخاص فيك!.*`, m, { mentions: [who] })
}
handler.help = ['wallet','محفظه','محفظة']
handler.tags = ['economy', 'section4']
handler.command = ['المحفظه', 'المحفظة', 'محفظه', 'wallet'] 

export default handler;