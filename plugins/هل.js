import 'util';
import 'path';
;

// متغير لتخزين آخر إجابة
let lastAnswer = null

function handler(m, { groupMetadata, command, conn, text, usedPrefix }) {
  if (!text) throw `ادخــل الســؤال`
  let ps = groupMetadata.participants.map(v => v.id)
  let a = ps.getRandom()

  let answers = [
    'احتمــال ضعيــف',
    'ᥡᥱ𐑈, ժᥱ𝖿𝗂ᥒ𝗂𝗍ᥱᥣᥡ',
    'مش أفتكــر كده',
    'مــستـحـيــل',
    'متيقــن جدًا',
    'مـــمكــن',
    'احتمــال ضعيــف',
    'انــت محظــوظ',
    'كان يمكــن يحصــل',
    'خيالــك واســع',
    'نص نص',
    'فيه احتمــال',
    'شــكلها صعبــة',
    'احتمــال ضعيــف جــدًا',
    'مستبعــدة',
    'أكيد لأ',
    'أيــوه جدًا',
    'خالــص لأ',
    'مــحــتـمــل',
    'علــى الأرجــح',
    'اســأل حــد تانــي',
    'للأســف لأ',
    'يمكــن قريب',
    'أســأل حــد تانــي أحســن',
    'أيــوه بس مش دلوقــت',
    '᥉ᥲᥡ ᥲ ρꭇᥲᥡᥱꭇ',
    'انـسى',
    'ســيبهــا على اللــه',
    'فيه أمــل',
    'مجــرد احتمــال، مش أكيــد',
    'مــع الوقــت'
  ]

  let x = pickRandomNoRepeat(answers)
  lastAnswer = x

  let top = `*⌗╏السؤـــال هــو : ${text}*

*⌗╏الأجابـــه : ${x}*`.trim()
  conn.sendFile(m.reply(top, null, { mentions: [a] }))
}

handler.help = handler.command = ['هل']
handler.tags = ['fun']
handler.group = true
handler.limit = 0

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function pickRandomNoRepeat(list) {
  let randomAnswer
  do {
    randomAnswer = pickRandom(list)
  } while (randomAnswer === lastAnswer)
  return randomAnswer
}