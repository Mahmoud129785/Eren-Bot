import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

const handler = async (m, { conn, usedPrefix, command, args, isAdmin, isBotAdmin }) => {
  const action = String(args?.[0] || '').trim().toLowerCase()

  if (action === 'قفل' || action === 'close' || action === 'lock') {
    if (!isAdmin) throw 'الأمر ده للأدمنية بس.'
    if (!isBotAdmin) throw 'البوت لازم يكون أدمن في الجروب.'

    await conn.groupSettingUpdate(m.chat, 'announcement')
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الجـــروب اتقفـــل.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }

  if (action === 'فتح' || action === 'open' || action === 'unlock') {
    if (!isAdmin) throw 'الأمر ده للأدمنية بس.'
    if (!isBotAdmin) throw 'البوت لازم يكون أدمن في الجروب.'

    await conn.groupSettingUpdate(m.chat, 'not_announcement')
    return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الجـــروب اتفتـــح.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
  }

  const prefix = usedPrefix || '.'
  const commandName = command || 'جروب'

  const rows = [
    {
      title: 'اقفــل الجــروب',
      description: 'امنــع الأعضــاء مــن الإرســال',
      id: `${prefix}${commandName} قفل`,
    },
    {
      title: 'افــتح الجــروب',
      description: 'اسمــح للأعضــاء بالإرســال',
      id: `${prefix}${commandName} فتح`,
    },
  ]

  try {
    const message = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              body: {
                text: '*إعدادات الجــروب*\n\n*اختــار الإجــراء المطلــوب:*',
              },
              footer: {
                text: 'Group Control',
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: 'اختــار الإجــراء',
                      sections: [
                        {
                          title: 'التحكــم في الجــروب',
                          rows,
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          },
        },
      },
      {
        userJid: conn.user?.id || conn.user?.jid,
        quoted: m,
      }
    )

    return await conn.relayMessage(
      m.chat,
      message.message,
      {
        messageId: message.key.id,
      }
    )
  } catch (error) {
    console.error('مشكلــة في قايمــة الجــروب:', error)

    return m.reply(
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ᥴһ᥆᥆᥉ᥱ*\n\n*⌗╏${prefix}${commandName} قفــل*\n*⌗╏${prefix}${commandName} فتــح*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
    )
  }
}

handler.help = ['جروب', 'جروب قفل', 'جروب فتح']
handler.tags = ['group']
handler.command = ['جروب', 'group']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler