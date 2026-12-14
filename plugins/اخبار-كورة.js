import { generateWAMessageContent, generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import fetch from 'node-fetch'
import cheerio from '../core/cheerio.js';let handler = async (m, { conn }) => {
  await m.react('')
  const res = await fetch('https://www.yallakora.com/newslisting')
  const html = await res.text()
  const $ = cheerio.load(html)

  const matches = []
  $('.matchesSliderLi').each((_, el) => {
    const tournament = $(el).find('.tourName').text().trim()
    const teamA = $(el).find('.teamA p').text().trim()
    const teamB = $(el).find('.teamB p').text().trim()
    const time = $(el).find('.matchStatus .time').text().trim()
    const imgA = $(el).find('.teamA img').attr('data-src') || $(el).find('.teamA img').attr('src')
    const imgB = $(el).find('.teamB img').attr('data-src') || $(el).find('.teamB img').attr('src')

    if (teamA && teamB && imgA && imgB) {
      matches.push({ tournament, teamA, teamB, time, imgA, imgB })
    }
  })

  if (!matches.length) {
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مفيـــش مباريـــات شغالـــة دلوقـــت علــى يلــا كـــورة.*\n\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }

  async function createImageMessage(url) {
    const { imageMessage } = await generateWAMessageContent(
      { image: { url } },
      { upload: conn.waUploadToServer }
    )
    return imageMessage
  }

  const decorationTop = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
  const decorationBottom = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
  const botCredit = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'

  let cards = []
  for (let i = 0; i < matches.slice(0, 10).length; i++) {
    const match = matches[i]
    const caption = `
${decorationTop}
 *${match.tournament}*
 *${match.teamA}* × *${match.teamB}*
 *${match.time}*
${decorationBottom}
${botCredit}`.trim()

    cards.push({
      body: proto.Message.InteractiveMessage.Body.fromObject({ text: caption }),
      header: proto.Message.InteractiveMessage.Header.fromObject({
        hasMediaAttachment: true,
        imageMessage: await createImageMessage(match.imgA)
      }),
      nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
        buttons: [{
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({
            display_text: 'تابــع على يلا كــورة',
            url: 'https://www.yallakora.com/match-center'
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
            text: `>  *أحدث مباريات اليوم من يلاكورة*\n\n${botCredit}`
          }),
          carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({ cards })
        })
      }
    }
  }, { quoted: m })

  await m.react("")
  await conn.relayMessage(m.chat, finalMessage.message, { messageId: finalMessage.key.id })
}

handler.help = ['اخبار-كورة']
handler.tags = ['news']
handler.command = ['اخبار-كورة']

export default handler