import fs from 'fs'
import path from 'path'

let handler = async (m, { conn, usedPrefix, command, text }) => {
  // تحديد مسار مجلد الإضافات (Plugins) بناءً على مسار التشغيل الحالي
  const pluginsDir = path.join(process.cwd(), 'plugins')
  
  if (!fs.existsSync(pluginsDir)) {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فولـــدر الإضافـــات مــش موجـــود فــي المســـار الحالـــي.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }

  await m.react('⏳')
  const statusMsg = { key: null } // progress message removed: one reply only

  let modifiedFiles = []
  let totalRemoved = 0

  // تعبير نمطي لالتقاط جميع الإيموجيات
  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{1F900}-\u{1F9FF}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu
  
  // الإيموجيات المستثناة
  const allowedEmojis = ['🪽', '🪽', '🪽', '🪽']

  try {
    const files = fs.readdirSync(pluginsDir).filter(file => file.endsWith('.js'))

    for (const file of files) {
      const filePath = path.join(pluginsDir, file)
      let content = fs.readFileSync(filePath, 'utf8')
      let originalContent = content
      let removedInThisFile = 0

      // استبدال الإيموجيات
      content = content.replace(emojiRegex, (match) => {
        if (allowedEmojis.includes(match)) {
          return match // الاحتفاظ بالإيموجيات المسموحة
        }
        removedInThisFile++
        return '' // حذف أي إيموجي آخر
      })

      if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8')
        modifiedFiles.push(`${file} (${removedInThisFile})`)
        totalRemoved += removedInThisFile
      }
    }

    try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
    await m.react('')

    if (modifiedFiles.length === 0) {
      return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مفيـــش إيموجـــي يتمســـح (أو كــل الإيموجـــي الموجـــود مــن النـــوع المسمـــوح).*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
    }

    let res = `الإضافــات اتنضفــت بنجــاح!\n\n`
    res += `*⌗╏الملفـــات اللـــي اتعدلـــت : ${modifiedFiles.length}*\n`
    res += `*⌗╏إجمالـــي الإيموجيـــز اللـــي اتشالـــت : ${totalRemoved}*\n\n`
    res += `الملفــات\n`
    res += modifiedFiles.map(f => `- ${f}`).join('\n')

    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${res}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

  } catch (error) {

    console.error(error)
    try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
    await m.react('')
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏حصــل خطــأ أثنـــاء المعالجـــة*\n${error.message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }
}

handler.help = ['مسح-الايموجي']
handler.tags = ['owner','section10']
handler.command = ['ايموجي', 'clear-emoji']
handler.owner = true // يفضل أن يكون للمطور فقط لتجنب التعديل العشوائي

handler.execOwner = true
export default handler