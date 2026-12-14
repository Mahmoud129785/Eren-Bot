import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

var handler = async (m, { conn, usedPrefix }) => {
const tips = [
  "إنت الوتر اللي قلبي بيعزف عليه، وهفضل أعزف لحنك العمر كله",
  "إنت النسمة اللي بتعدي على قلبي وتسيب ريحة حــب",
  "نفسي أكون قطرة ماية على شفايفك تفضل معاك كل لحظة",
  "إنت النور اللي بينوّر عتمة أيامي",
  "حبك زي المطر، بينزل من غير ما يستأذن",
  "إنت القمر اللي بيصحى كل ليلة عشان يطمن عليّا",
  "صوتك أحلى من أي أغنية سمعتها",
  "لو الحب كلام، كنت كتبت اسمك في كل صفحة",
  "إنت السبب إن قلبي بقى بيدق بسرعة",
  "عينيك أول مكان بحس فيه إني في بيتي",
  "ضحكتك هي الحاجة الوحيدة اللي بتنقذ يومي",
  "كل ما أقول هبطل أفكر فيك، ألاقي نفسي بفكر فيك أكتر",
  "إنت الحلم اللي مش عايز أصحى منه",
  "حبك مش حاجة بتحصل، حبك حاجة بختارها كل يوم",
  "إنت الدفا اللي بدور عليه في عز البرد",
  "لو الدنيا كلها اتغيرت، إنت هتفضل أحلى حاجة فيها",
  "إنت البداية اللي نفسي متبقاش ليها نهاية",
  "بحبك بطريقة مفيش ليها تفسير، وده أحلى تفسير",
  "إنت اللي خليت قلبي يفهم معنى الكلمة الحلوة",
  "كل حاجة فيّ بتحنّ لك، حتى الحاجات اللي متعرفكش",
  "إنت أجمل صدفة حصلت في حياتي",
  "لو كان الحب بحر، كنت غرقت من أول نظرة",
  "إنت السبب إن يومي العادي بقى حاجة حلوة",
  "قلبك أول مكان حسّيت فيه بالأمان",
  "بحبك، والباقي تفاصيل",
 ] 
const randomImage = tips[Math.floor(Math.random() * tips.length)];
   var messa = await prepareWAMessageMedia({ image: { url:'https://telegra.ph/file/51325ec1160cfe22a7111.jpg' } }, { upload: conn.waUploadToServer });
let msg = generateWAMessageFromContent(m.chat, {
  viewOnceMessage: {
    message: {
        "messageContextInfo": {
          "deviceListMetadata": {},
          "deviceListMetadataVersion": 2
        },
        interactiveMessage: proto.Message.InteractiveMessage.create({
          body: proto.Message.InteractiveMessage.Body.create({
            text: `*${randomImage}*\n*── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆ ── ⋆⋆*`
          }),
          footer: proto.Message.InteractiveMessage.Footer.create({
            text: "> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*"
          }),
          header: proto.Message.InteractiveMessage.Header.create({
            title: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯",
            subtitle: "هتفــضل إيــه؟",
            hasMediaAttachment: true, 
            imageMessage: messa.imageMessage, 
          }),
          nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
            buttons: [
              {
               name: "quick_reply",
               buttonParamsJson:JSON.stringify({
                 "display_text":"كامــان","id":".غزل" 
                })
               }, 
              {
                "name": "quick_reply",
                "buttonParamsJson": "{\"display_text\":\"الدعـــم\",\"id\":\".الدعم\"}"
               } 
              ],
          })
        })
    }
  }
}, {})

await conn.relayMessage(msg.key.remoteJid, msg.message, { messageId: msg.key.id })

} 
handler.tags = ['frasss'];
handler.command = ['𝖿ᥣ𝗂ꭇ𝗍','𝖿ᥣ𝗂ꭇ𝗍 ᥕ𝗂𝗍һ mᥱ','𝗍ᥱᥲ᥉ᥱ mᥱ'];
export default handler;