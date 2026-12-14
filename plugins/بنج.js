import { performance } from 'perf_hooks'
import { tr } from '../core/i18n.js'

const box = (lines) => `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
${lines}

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

let handler = async (m, { conn }) => {
  const ts = Number(m.messageTimestamp?.low ?? m.messageTimestamp ?? 0)
  const inbound = ts ? Math.max(0, Date.now() - ts * 1000) : null
  // real round trip to WhatsApp servers (protocol ping, no visible message)
  let rtt = null
  try {
    const t0 = performance.now()
    await Promise.race([
      conn.query({ tag: 'iq', attrs: { to: '@s.whatsapp.net', type: 'get', xmlns: 'w:p' }, content: [{ tag: 'ping', attrs: {} }] }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))
    ])
    rtt = performance.now() - t0
  } catch (e) { console.error('[ping]', e?.message) }
  const lines = []
  if (rtt !== null) lines.push(tr(m.sender, `*⌗╏» ᥉ρᥱᥱժ : ${Math.round(rtt)} m𐑈*`, `*⌗╏» السرعـــة : ${Math.round(rtt)} ms*`))
  if (inbound !== null) lines.push(tr(m.sender, `*⌗╏» ᥲꭇꭇ𝗂᥎ᥲᥣ : ${Math.round(inbound)} m𐑈*`, `*⌗╏» الاستجابـــة : ${Math.round(inbound)} ms*`))
  if (!lines.length) lines.push(tr(m.sender, '*⌗╏» ᥉ρᥱᥱժ : N/A*', '*⌗╏» الســرعة : غير متــاح*'))
  await m.reply(box(lines.join('\n')))
}
handler.help = ['بنج']
handler.tags = ['main']
handler.command = ['بنج', 'سرعة', 'س', 'ping']

handler.meta = true
export default handler
