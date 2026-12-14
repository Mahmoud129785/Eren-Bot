import { EREN } from './helpers/decoration.js'
import { createHash } from 'crypto'


const SEC = 'قـسـم اوامـر الأعـضـاء'

let Reg = /\|?(.*)([.|] *?)([0-9]*)$/i

let handler = async function (m, { conn, text, usedPrefix, command }) {
  let user = global.db.data.users[m.sender]
  let name2 = conn.getName(m.sender)

  if (user.registered === true)
    throw EREN(SEC, [
      '🪽 لـقـد قـمـت بـالـتـسـجـيـل بـالـفـعـل',
      '---',
      '🪽 هـل تـريـد إعـادة الـتـسـجـيـل؟',
      `🪽 اسـتـخـدم: ${usedPrefix}الغاء-تسجيل <الـرقـم الـتـسـلـسـلـي>`
    ], '🪽')

  if (!Reg.test(text))
    throw EREN(SEC, [
      '🪽 الـتـنـسـيـق غـيـر صـحـيـح',
      '---',
      '🪽 مـثـال:',
      `${usedPrefix + command} ${name2}.16`
    ], '🪽')

  let [_, name, splitter, age] = text.match(Reg)

  if (!name) throw EREN(SEC, ['🪽 لا يـمـكـن أن يـكـون الاسـم فـارغـا'], '🪽')
  if (!age) throw EREN(SEC, ['🪽 لا يـمـكـن أن يـكـون الـعـمـر فـارغـا'], '🪽')
  if (name.length >= 45) throw EREN(SEC, ['🪽 الاسـم طـويـل جـدا'], '🪽')

  age = parseInt(age)
  if (age > 100) throw EREN(SEC, ['🪽 الـعـمـر كـبـيـر جـدا'], '🪽')
  if (age < 5) throw EREN(SEC, ['🪽 الـعـمـر صـغـيـر جـدا'], '🪽')

  user.name = name.trim()
  user.age = age
  user.regTime = +new Date()
  user.registered = true

  let sn = createHash('md5').update(m.sender).digest('hex')

  let txt = EREN(SEC, [
    '🪽 تـم تـسـجـيـلـك بـنـجـاح',
    '---',
    `🪽‍🪽 الاسـم: ${name}`,
    `🪽 الـعـمـر: ${age}`,
    `🪽 رقـمـك: wa.me/${m.sender.split`@`[0]}`,
    `🪽 الـرقـم الـتـسـلـسـلـي:`,
    sn,
    '---',
    '🪽 الـمـكـافـأة',
    `🪽 الـمـاس: ${user.limit}`,
    `🪽 الـفـلـوس: ${user.money}`,
    `🪽 نـقـاط الـخـبـرة: ${user.exp}`
  ], '🪽')

  let profilePic
  try {
    profilePic = await conn.profilePictureUrl(m.sender, 'image')
  } catch (e) {
    profilePic = 'https://raw.githubusercontent.com/Mohnd32145/Media/master/menus/img2.jpg'
  }

  await conn.sendMessage(m.chat, {
    image: { url: profilePic },
    caption: txt
  }, { quoted: m })
}

handler.help = ['تسجيل <الاسم.العمر>']
handler.tags = ['rg', 'section3']
handler.command = ['تسجيل', 'reg', 'ريج', 'سجلني']

export default handler
