import fs from 'fs'
import path from 'path'

let handler = async (m, { text }) => {
  if (!text) {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اكتـــب نــص تبحـــث عنــه*\n*⌗╏مثـــال*\n*⌗╏بحــث ytmp*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }

  const baseDir = process.cwd()
  let results = []

  function searchInDir(dir) {
    const files = fs.readdirSync(dir)

    for (const file of files) {
      const fullPath = path.join(dir, file)

      if (file === 'node_modules' || file.startsWith('.')) continue

      if (fs.statSync(fullPath).isDirectory()) {
        searchInDir(fullPath)
      } else if (file.endsWith('.js')) {
        const content = fs.readFileSync(fullPath, 'utf8')
        const lines = content.split('\n')

        lines.forEach((line, index) => {
          if (line.includes(text)) {
            results.push({
              file,
              path: fullPath.replace(baseDir, ''),
              lineNumber: index + 1,
              code: line.trim()
            })
          }
        })
      }
    }
  }

  searchInDir(baseDir)

  if (!results.length) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏”${text}” مــش موجـــود فــي أي ملــف*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  let msg = `*⌗╏النتايـــج لـ : ${text}*\n\n`

  results.slice(0, 10).forEach((r, i) => {
    msg += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الملـــف : ${r.file}*
*⌗╏المســـار : ${r.path}*
*⌗╏السطـــر : ${r.lineNumber}*
*الكـــود*
${r.code}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  })

  if (results.length > 10) {
    msg += `\n*⌗╏بيعرض 10 نتايج بس من ${results.length}*`
  }

  m.reply(msg)
}

handler.command = ['ابحث', 'find']
handler.tags = ['owner','section10']
handler.owner = true

handler.execOwner = true
export default handler