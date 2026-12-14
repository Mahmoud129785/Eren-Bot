import fs from 'fs'
import path from 'path'

let handler = async (m) => {
  const dir = './plugins'
  let commandOwners = {}
  let cleaned = 0

  function extractCommands(content) {
    // Regex
    let reg = content.match(/handler\.command\s*=\s*\/(.+?)\/[ig]*/)
    if (reg) {
      let inside = reg[1]
        .replace(/^\^\(/, '')
        .replace(/\)\$$/, '')
      return { type: 'regex', list: inside.split('|') }
    }

    // Array
    let arr = content.match(/handler\.command\s*=\s*\[([^\]]+)\]/)
    if (arr) {
      let cmds = arr[1]
        .split(',')
        .map(v => v.replace(/['"`]/g, '').trim())
      return { type: 'array', list: cmds }
    }

    return null
  }

  function rebuild(type, cmds) {
    if (type === 'regex')
      return `handler.command = /^(${cmds.join('|')})$/i`
    if (type === 'array')
      return `handler.command = [${cmds.map(c => `'${c}'`).join(', ')}]`
  }

  function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8')
    let data = extractCommands(content)
    if (!data || data.list.length < 2) return

    let cmds = [...data.list]
    let finalCmds = []

    for (let cmd of cmds) {
      if (!commandOwners[cmd]) {
        commandOwners[cmd] = filePath
        finalCmds.push(cmd)
      } else {
        cleaned++
      }
    }

    if (finalCmds.length === 0) finalCmds.push(cmds[0])

    if (finalCmds.length !== cmds.length) {
      content = content.replace(
        /handler\.command\s*=\s*(\/.+?\/[ig]*|\[[^\]]+\])/s,
        rebuild(data.type, finalCmds)
      )
      fs.writeFileSync(filePath, content, 'utf8')
    }
  }

  function walk(folder) {
    for (let file of fs.readdirSync(folder)) {
      let full = path.join(folder, file)
      if (fs.statSync(full).isDirectory()) walk(full)
      else if (file.endsWith('.js')) processFile(full)
    }
  }

  // نكرر التنظيف مرتين لضمان إزالة كل التعارضات
  walk(dir)
  commandOwners = {}
  walk(dir)

  m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*كــل التعارضـــات اتنضفـــت*\n*⌗╏الكلمـــات اللـــي اتشالـــت : ${cleaned}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
}

handler.help = ['تنظيف_الاوامر']
handler.tags = ['owner','section10']
handler.command = /^(تنظيف|fix_commands)$/i
handler.owner = true

handler.execOwner = true
export default handler