// م࣬ــࢪحہּٰـبٚأ بٚـڪٰٖ فَــي أوٰأم࣬ـࢪ ۿأݪــڪٰٖي ؍ ゙ ُ𓂁
// أوٰأم࣬ــࢪ م࣬ٺم࣬يــژۿ . ⊹
// حہּٰقَــــوٰقَ 𝒎𝒐𝒏𝒕𝒆 𝒅𝒆𝒗 
// أݪــسٰࢪقَــۿ ݪأ ٺــفَـيډڪٰٖ يم࣬غٰــفَݪ
// أسٰـم࣬ أݪأم࣬ــࢪ _allfake.js
// ٺـأࢪيخَ صَـنٰأـ؏ٚـۿ أݪــبٚوٰٺ ؍ ゙ ُ𓂁 2024_9_22
// ࢪأبٚــطَ قَنٰــأۿ أݪم࣬ــطَــوٰࢪ ..).
// global.channel (core/channel.js)

import '@whiskeysockets/baileys';
import 'fs';
import fetch from 'node-fetch'
import 'axios';
import moment from 'moment-timezone'

var handler = m => m
handler.all = async function (m) { 
global.canalIdM = global.ch ? [global.ch] : []
global.canalNombreM = ['قناة ايرين']
global.channelRD = await getRandomChannel()

global.d = new Date(new Date + 3600000)
global.locale = 'es'
global.dia = d.toLocaleDateString(locale, {weekday: 'long'})
global.fecha = d.toLocaleDateString('es', {day: 'numeric', month: 'numeric', year: 'numeric'})
global.mes = d.toLocaleDateString('es', {month: 'long'})
global.año = d.toLocaleDateString('es', {year: 'numeric'})
global.tiempo = d.toLocaleString('en-US', {hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: true})

var canal = 'global.channel (core/channel.js)'  
var comunidad = 'https://chat.whatsapp.com/KcLzu10RzTnFnhH62ubGrV?s=cl&p=a&iam=2'
var git = 'global.channel (core/channel.js)'
var github = 'global.channel (core/channel.js)' 
var correo = ''
global.redes = [canal, comunidad, git, github, correo].getRandom()

global.nombre = m.pushName || 'Anónimo'
global.packsticker = `°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°\nᰔᩚ Usuario: ${nombre}\n Bot: ${botname}\n Fecha: ${fecha}\nⴵ Hora: ${moment.tz('America/Caracas').format('HH:mm:ss')}`
global.packsticker2 = `\n°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°\n\n${dev}`

global.fkontak = { key: { participants:"0@s.whatsapp.net", "remoteJid": "status@broadcast", "fromMe": false, "id": "Halo" }, "الرسالة": { "contactMessage": { "vcard": `BEGIN:VCARD\nVERSION:3.0\nN:Sy;Bot;;;\nFN:y\nitem1.TEL;waid=${m.sender.split('@')[0]}:${m.sender.split('@')[0]}\nitem1.X-ABLabel:Ponsel\nEND:VCARD` }}, "participant": "0@s.whatsapp.net" }

// دالة لإنشاء contextInfo مخصص لإعادة التوجيه من القناة
global.getFakeForward = async (thumbnail = null) => {
  const channel = await getRandomChannel()
  return {
    contextInfo: {
      isForwarded: true,
      forwardingScore: 999,
      forwardedNewsletterMessageInfo: {
        newsletterJid: channel.id,
        serverMessageId: -1,
        newsletterName: channel.name
      },
      externalAdReply: {
        title: global.botname || '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*',
        body: global.dev || 'Johan',
        thumbnail: thumbnail || await (await fetch(global.icono || 'https://raw.githubusercontent.com/mzml-gg/Api-creds.json-/main/IMG-20260320-WA0382.jpg')).buffer(),
        sourceUrl: global.redes,
        mediaType: 1,
        renderLargerThumbnail: false
      }
    }
  }
}

// دالة للتحقق مما إذا كانت الرسالة تحتوي على أزرار
function hasButtons(content) {
  if (!content) return false
  return !!(
    content.buttons ||
    content.interactiveMessage ||
    content.list ||
    (content.viewOnceMessage?.message?.interactiveMessage)
  )
}

// Monkey-patch لـ conn.sendMessage لإضافة contextInfo تلقائيًا
const conn = this.conn
if (conn && !conn._fakeForwardPatched) {
  const originalSendMessage = conn.sendMessage
  conn.sendMessage = async function (jid, content, options = {}) {
    // إذا كانت الرسالة تحتوي على أزرار، لا نضيف التوجيه
    if (!hasButtons(content) && !options.skipFakeForward) {
      const fakeForward = await global.getFakeForward()
      options = {
        ...options,
        contextInfo: {
          ...(options.contextInfo || {}),
          ...fakeForward.contextInfo
        }
      }
    }
    return originalSendMessage.call(this, jid, content, options)
  }
  conn._fakeForwardPatched = true
}

// تعريف rcanal القديم للتوافق (اختياري)
global.rcanal = await global.getFakeForward()
}

export default handler

;

async function getRandomChannel() {
let randomIndex = Math.floor(Math.random() * canalIdM.length)
let id = canalIdM[randomIndex]
let name = canalNombreM[randomIndex]
return { id, name }
}