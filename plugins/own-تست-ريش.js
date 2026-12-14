// temporary diagnostics: .ريش1 .. .ريش4 (owner only)
import { AIRich } from '../core/NIXCODE.js'
import { MetaRich, sendMeta } from '../core/meta.js'

let handler = async (m, { conn, command }) => {
  const n = String(command).replace(/\D/g, '')
  globalThis.__noBotNode = false
  try {
    if (n === '1') {
      await new AIRich(conn).addText('**V1** AIRich + bot node').addTable([['a', 'b'], ['1', '2']]).send(m.chat, { quoted: m })
    } else if (n === '2') {
      globalThis.__noBotNode = true
      await new AIRich(conn).addText('**V2** AIRich without bot node').addTable([['a', 'b'], ['1', '2']]).send(m.chat, { quoted: m })
    } else if (n === '3') {
      globalThis.__noBotNode = true
      await sendMeta(conn, m.chat, new MetaRich().markdown('**V3** MetaRich without bot node'), { quoted: m, fallback: 'نــص بديــل v3' })
    } else if (n === '5') {
      globalThis.__noBotNode = true
      await new AIRich(conn).addText('v5** نــص غنــي بس').send(m.chat, { quoted: m })
    } else if (n === '6') {
      globalThis.__noBotNode = true
      await new AIRich(conn).addText('**V6** text + code').addCode('javascript', 'const a = 1;').send(m.chat, { quoted: m })
    } else if (n === '7') {
      globalThis.__noBotNode = true
      await new AIRich(conn).addText('**V7** text + suggestions').addSuggest(['.اوامر', '.بينج']).send(m.chat, { quoted: m })
    } else if (n === '4') {
      await conn.relayMessage(m.chat, { viewOnceMessage: { message: { interactiveMessage: { header: { title: 'V4', hasMediaAttachment: false }, body: { text: '*V4 native flow buttons*' }, footer: { text: 'test' }, nativeFlowMessage: { buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.اوامر' }) }] } } } } }, {})
    }
  } finally { globalThis.__noBotNode = false }
}
handler.command = /^(ريش[1-7])$/i
handler.rowner = true
handler.tags = ['owner','section10']
export default handler
