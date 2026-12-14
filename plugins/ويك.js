import { generateWAMessageContent, generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import axios from 'axios'
import * as cheerio from 'cheerio'

let handler = async (m, { conn, text, command, usedPrefix }) => {
  if (!text) throw `️ أرســـل الكلمـــة التـــي تريـــد البحـــث عنهـــا.\n\nمثـــال: *${usedPrefix + command} ناروتـــو*`

  await m.react('⌛')
  conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*بــدوّر فــي ويكيبيديـــا...*\n\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m)

  async function createImageMessage(url) {
    const { imageMessage } = await generateWAMessageContent(
      { image: { url } },
      { upload: conn.waUploadToServer }
    )
    return imageMessage
  }

  try {
    const url = `https://ar.m.wikipedia.org/w/index.php?search=${encodeURIComponent(text)}&title=خــاص:بحــث&profile=advanced&fulltext=1&ns0=1`

    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept-Language': 'ar,en;q=0.9'
      }
    })

    const $ = cheerio.load(res.data)

    let results = []
    $('.mw-search-result').each((i, el) => {
      if (i < 10) {
        const title = $(el).find('.mw-search-result-heading a').text()
        const link = 'https://ar.m.wikipedia.org' + $(el).find('.mw-search-result-heading a').attr('href')
        const snippet = $(el).find('.searchresult').text().trim().slice(0, 200) + '...'

        // صورة (لو وجدت)
        let img = $(el).find('img').attr('src')
        if (img && !img.startsWith('http')) {
          img = 'https:' + img
        }
        if (!img) img = KIMG(5) // صورة افتراضية

        results.push({ title, link, snippet, img })
      }
    })

    if (results.length === 0) {
      await m.react("")
      return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏مفيـــش نتايـــج لـ “${text}” .*

⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }

    const decorationTop = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
    const decorationBottom = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
    const botCredit = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'

    let cards = []
    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      cards.push({
        body: proto.Message.InteractiveMessage.Body.fromObject({
          text: 
`${decorationTop}
 *${r.title}*

 ${r.snippet}

 ${r.link}
${decorationBottom}
${botCredit}`
        }),
        header: proto.Message.InteractiveMessage.Header.fromObject({
          hasMediaAttachment: true,
          imageMessage: await createImageMessage(r.img)
        }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
          buttons: [{
            name: "cta_url",
            buttonParamsJson: JSON.stringify({
              display_text: "افــتح المقــال",
              url: r.link
            })
          }]
        })
      })
    }

    const finalMessage = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.fromObject({
            body: proto.Message.InteractiveMessage.Body.create({
              text: `>  *تــم العثـــور علــى ${results.length} نتيجـــة لبحثـــك: "${text}"*\n\n${botCredit}`
            }),
            carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({
              cards
            })
          })
        }
      }
    }, { quoted: m })

    await m.react("")
    await conn.relayMessage(m.chat, finalMessage.message, { messageId: finalMessage.key.id })

  } catch (e) {
    console.error('مشكلــة في ويكيبيديــا', e)
    m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*حصلـــت مشكلـــة وإحنـــا بنجيـــب النتايـــج مــن ويكيبيديـــا*\n\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }
}

handler.help = ['ويك <كلمة>']
handler.tags = ['بحث']
handler.command = /^(ويك)$/i

export default handler