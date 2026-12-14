import { EREN } from './helpers/decoration.js'
import fetch from "node-fetch"


const SEC = 'قـسـم الـتـحـويـل'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return conn.reply(m.chat, EREN(SEC, [
    '🪽 اكـتـب الـمـبـلـغ + الـعـمـلـة + الـعـمـلـة الـمـسـتـهـدفـة',
    `🪽 مـثـال: ${usedPrefix + command} 2 usd egp`
  ], '🪽'), m)

  let args = text.split(" ")
  if (args.length < 3) return conn.reply(m.chat, EREN(SEC, [
    '🪽 الـصـيـغـة غـيـر صـحـيـحـة',
    `🪽 مـثـال: ${usedPrefix + command} 50 eur usd`
  ], '🪽'), m)

  let amount = parseFloat(args[0])
  let from = args[1].toUpperCase()
  let to = args[2].toUpperCase()

  try {
    // نجلب كل أسعار الصرف من العملة "from"
    let res = await fetch(`https://open.er-api.com/v6/latest/${from}`)
    let json = await res.json()

    if (!json.rates || !json.rates[to]) {
      return conn.reply(m.chat, EREN(SEC, ['🪽 الـعـمـلـة غـيـر مـدعـومـة أو حـصـل خـطـأ'], '🪽'), m)
    }

    let rate = json.rates[to]
    let result = (amount * rate).toFixed(2)

    conn.reply(
      m.chat,
      EREN(SEC, [
        '🪽 تـحـويـل الـعـمـلات',
        '---',
        `🪽 ${amount} ${from} = ${result} ${to}`
      ], '🪽'),
      m
    )
  } catch (e) {
    console.error(e)
    conn.reply(m.chat, EREN(SEC, ['🪽 حـصـل خـطـأ أثـنـاء جـلـب الـبـيـانـات'], '🪽'), m)
  }
}

handler.tags = ['section2']
handler.command = ["حول", "currency", "convert"]
export default handler
