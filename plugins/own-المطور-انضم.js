let handler = async (m, { conn, text, usedPrefix, command, args, participants, isOwner }) => {
  const igfg = ''
  if (typeof conn.sendButton !== 'function') {
    conn.sendButton = async (chat, body, _footer, _buttons, _quoted, opts) => conn.sendMessage(chat, { text: body, mentions: (opts && opts.mentions) || [] })
  }

   if (!isOwner) return conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ضــيّف البـــوت لجـــروب*\n\n*⌗╏һᥱᥡ @${m.sender.split('@')[0]}*\n*لــو عايـــز تضيـــف البـــوت لجـــروب، اطلـــب مــن صاحـــب البـــوت*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`.trim(), igfg, null, [
       ['كلّــم صاحــب البوت', `${usedPrefix}buyprem`]] , m, { mentions: [m.sender] })

  let linkRegex = /chat.whatsapp.com\/([0-9A-Za-z]{20,24})/i
  let delay = time => new Promise(res => setTimeout(res, time))

  let [_, code] = text.match(linkRegex) || []
  if (!args[0]) throw ` ابعـــت رابـــط الجـــروب يــا زعيـــم\n\n  مثـــال:\n *${usedPrefix + command}* <الرابـــط>`
  if (!code) throw ` الرابط ده مش مظبوط يا فندم!`
  
  m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*ادينـــي كــام ثانيـــة، بدخـــل الجـــروب دلوقـــت*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  await delay(3000)
  try {
  let res = await conn.groupAcceptInvite(code)
  let b = await conn.groupMetadata(res)
  let d = b.participants.map(v => v.id)
  let member = d.toString()

  await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*البـــوت دخــل الجـــروب بنجـــاح!*\n\n*⌗╏معلومـــات الجروبـــة*\n\n*⌗╏الاســـم : ${await conn.getName(res)}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  await conn.reply(res, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*أهلـــاً بالكـــل!*\n\n*⌗╏@${m.sender.split('@')[0]} هــو اللـــي عزمنـــي*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m, {
    mentions: d
  }).then(async () => {
    await delay(7000)
  }).then(async () => {
    await conn.reply(res, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*اهـــدوا كلكـــم!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, 0)
  })

  } catch (e) {
      conn.reply(global.owner[1]+'@s.whatsapp.net', e)
      throw `في مشكلة في دعوة البوت للجروب.`
  }
}
handler.help = ['join <chat.whatsapp.com>']
handler.tags = ['owner','section10']
handler.owner = true
handler.command = ['join', 'انضم'] 

//handler.owner = true

export default handler
