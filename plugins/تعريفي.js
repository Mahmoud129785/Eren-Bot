import { EREN } from './helpers/decoration.js'
import { createHash } from 'crypto'


const SEC = 'قـسـم اوامـر الأعـضـاء'

let handler = async function (m, { conn, text, usedPrefix }) {
let sn = createHash('md5').update(m.sender).digest('hex')
m.reply(EREN(SEC, ['🪽 رقـمـك الـتـعـريـفـي هـو:', '---', `\`${sn}\``], '🪽'))
}
handler.help = ['mysn']
handler.tags = ['rg', 'section3']
handler.command = ['nserie', 'sn', 'mysn','تعريفي']
handler.register = true
export default handler
