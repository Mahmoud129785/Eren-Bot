import fetch from 'node-fetch'
import { JSDOM } from 'jsdom'

let handler = async (m, { conn, text, args }) => {
  let inputText = text ? text : m.quoted && m.quoted.text ? m.quoted.text : null
  
  // إذا كان الرقم (اختيار خط)
  if (args[0] && !isNaN(args[0]) && global.zakharaf && global.zakharaf[m.sender]) {
    let index = parseInt(args[0]) - 1
    let styles = global.zakharaf[m.sender]
    
    if (index >= 0 && index < styles.length) {
      m.reply(styles[index].value)
      await m.react('🪽')
      delete global.zakharaf[m.sender]
      return
    } else {
      return m.reply(`*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ أنـا اسـمـي 🪽 ᥱꭇᥱᥒ 𝐁𝐎𝐓 🪽*
*⌗╏ انـا خـادم الـسـيـد ᥱꭇᥱᥒ*
*⌗╏ قـبـل كـل امـر ضـع 🪽 . 🪽*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽‍🪽 قـسـم اوامـر الأعـضـاء*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 رقـم غـيـر صـالـح*
*⌗╏ 🪽 اكـتـب رقـم بـيـن 1 و ${styles.length}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
    }
  }
  
  // إذا ما فيه نص
  if (!inputText) {
    return m.reply(`*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ أنـا اسـمـي 🪽 ᥱꭇᥱᥒ 𝐁𝐎𝐓 🪽*
*⌗╏ انـا خـادم الـسـيـد ᥱꭇᥱᥒ*
*⌗╏ قـبـل كـل امـر ضـع 🪽 . 🪽*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽‍🪽 قـسـم اوامـر الأعـضـاء*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 اكـتـب الـنـص الـلـي عـايـز تـزخـرفـه*
*⌗╏ 🪽 مـثـال: .زخـرفـة ᥱꭇᥱᥒ 𝐁𝐎𝐓*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }
  
  await m.react('🪽')
  
  try {
    let res = await fetch('http://qaz.wtf/u/convert.cgi?text=' + encodeURIComponent(inputText))
    let html = await res.text()
    let dom = new JSDOM(html)
    let table = dom.window.document.querySelector('table').children[0].children
    let styles = []
    let message = `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ أنـا اسـمـي 🪽 ᥱꭇᥱᥒ 𝐁𝐎𝐓 🪽*
*⌗╏ انـا خـادم الـسـيـد ᥱꭇᥱᥒ*
*⌗╏ قـبـل كـل امـر ضـع 🪽 . 🪽*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽‍🪽 قـسـم اوامـر الأعـضـاء*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 الـزخـارف الـمـتـاحـة لـ "${inputText}":*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*\n`
    
    for (let i = 0; i < table.length; i++) {
      let tr = table[i]
      let name = tr.querySelector('.aname').innerHTML
      let content = tr.children[1].textContent.replace(/^\n/, '').replace(/\n$/, '')
      styles.push({ name, value: content })
      message += `*⌗╏ ${i + 1}.* ${content}\n`
    }
    
    message += `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 اكـتـب .زخـرفـة ${inputText} 1 لـتـحـديـد الـزخـرفـة*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`
    
    // تخزين الزخارف مؤقتاً للمستخدم
    if (!global.zakharaf) global.zakharaf = {}
    global.zakharaf[m.sender] = styles
    
    await m.reply(message)
    await m.react('🪽')
    
  } catch (e) {
    console.log(e)
    m.reply(`*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ أنـا اسـمـي 🪽 ᥱꭇᥱᥒ 𝐁𝐎𝐓 🪽*
*⌗╏ انـا خـادم الـسـيـد ᥱꭇᥱᥒ*
*⌗╏ قـبـل كـل امـر ضـع 🪽 . 🪽*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽‍🪽 قـسـم اوامـر الأعـضـاء*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 فـشـل فـي جـلـب الـزخـارف*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`)
  }
}

handler.tags = ['section2']
handler.command = ['زخرفة']
export default handler