// plugins/ثريدز.js - Threads via /api/download/all (api.vexeldev.bond)
import { run } from './helpers/downloads.js'

const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'

const box = (lines) => [D, ...lines, D, F, D].join('\n')

let handler = async (m, { conn, text, command }) => {
  try {
    await run(conn, m, { platform: 'threads', route: '/api/download/all', text, label: 'Threads', box, cmd: command })
  } catch (e) {
    await conn.sendMessage(m.chat, { text: box(['*' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
  }
}

handler.help = ['ثريدز <link>']
handler.tags = ['downloader']
handler.command = ["ثريدز"]
export default handler
