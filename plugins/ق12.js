import { channelLine } from '../core/channel.js'
// plugins/ق12.js — صفحة القسم 12: توليد الصور والفيديو
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'

let handler = async (m, { conn }) => {
  const tag = '@' + String(m.sender).split('@')[0]
  const msg = `${D}
*⌗╏أهلاً ${tag} في قسم توليد الصور والفيديو*
${D}
*قايمــة القســم*

*⌗╏تخيل*
> *⌗╏توليــد صــورة *

*⌗╏تخيل-فلوكس*
> *⌗╏توليــد صــورة *

*⌗╏تخيل-نانو*
> *⌗╏توليــد صــورة *

*⌗╏محركات*
> *⌗╏المحركــات المتاحــة*

*⌗╏توليد-فيديو1*
> *⌗╏توليــد فيديــو من نص — اختــار المدة لحد 15 ثانيــة*

*⌗╏توليد-فيديو2*
> *⌗╏توليــد فيديــو من نص — اختــار المدة لحد 12 ثانيــة*
${D}
${F}
${channelLine()}
${D}`
  try { await conn.sendMessage(m.chat, { text: msg, mentions: [m.sender] }) }
  catch { await conn.sendMessage(m.chat, { text: msg }) }
}

handler.command = /^(ق12)$/i
handler.tags = ['section12']
export default handler
