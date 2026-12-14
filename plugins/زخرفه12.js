import { EREN } from './helpers/decoration.js'

const SEC = 'قـسـم الـتـحـويـل'

function handler(m, { text, usedPrefix, command }) {
  let teks = text ? text : m.quoted && m.quoted.text ? m.quoted.text : null

  if (!teks) throw EREN(SEC, [
    '🪽 اكـتـب الـنـص الـلـي تـريـد زخـرفـتـه أو رد عـلـى رسـالـة',
    `🪽 مـثـال: ${usedPrefix + command} EREN 𝐁𝐎𝐓`
  ], '🪽')

  // الناتج نص خام فقط ليسهل نسخه
  m.reply(teks.replace(/[a-z0-9]/gi, v => {
    return {
      // small letters
      'a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣',
      'k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭',
      'u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳',

      // capital letters
      'A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉',
      'K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓',
      'U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙',

      // numbers
      '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒',
      '5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗'
    }[v] || v
  }))
}

handler.help = ['mathbold']
handler.tags = ['tools', 'section2']
handler.command = ['زخرفه12', 'ك', 'كيب']
export default handler
