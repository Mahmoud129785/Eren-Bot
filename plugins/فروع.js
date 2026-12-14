// قسم التحويل — ايرين
// زخرفة ايرين + حقوق Johan
import { safe } from './helpers/conversion.js'
import 'crypto';
import { CHANNEL_LINK } from '../core/channel.js'

let handler = async (m, { conn }) => {
 let more = String.fromCharCode(8206);
  let done = '🪽';
      m.react(done);
 let teks = `
 ${pickRandom([`
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏ فروع ᥱꭇᥱᥒ*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏ قــروب الــدعــم*
> ~*${CHANNEL_LINK}*~
> *⌗╏ رابــط  مــوثــوق ⇧🪽⇧*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏ قــروب الأســتــقــبــال*
> ~*${CHANNEL_LINK}*~
> *⌗╏ رابــط  مــوثــوق ⇧🪽⇧*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏ قــروب الــطــلــبــات*
> ~*${CHANNEL_LINK}*~
> *⌗╏ رابــط  مــوثــوق ⇧🪽⇧*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏ قــروب الاخــبــار*
> ~*قـــريـــبـــاً*~
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*
> *⌗╏قناة البوت: ${CHANNEL_LINK}*`])}
`.trim()
  conn.sendMessage(m.chat, { text: teks }, { quoted: m })}
  
  handler.command = ['فروع', 'فرع', 'groups', 'groupguru', 'gugp', 'ggp', 'gpguru'];

export default safe('فروع', handler)
  
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}