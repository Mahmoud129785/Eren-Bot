// plugins/eren-channels.js — channels list from https://api.vexeldev.bond/api/tools/channels
import axios from 'axios'

const API = 'https://api.vexeldev.bond/api/tools/channels'
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
const box = (lines) => [D, ...lines, D, F, D].join('\n')

let handler = async (m, { conn }) => {
  try {
    const r = await axios.get(API, { timeout: 20000 })
    const d = r.data || {}
    const list = d.channels || []
    if (!list.length) return conn.sendMessage(m.chat, { text: box(['*⌗╏مفيــش قنــوات فــي الرد*']) }, { quoted: m })
    return conn.sendMessage(m.chat, { text: box([
      '*⌗╏قنــوات البــوت : ' + list.length + '*',
      ...list.map((c) => '*⌗╏' + (c.name || '') + (c.role ? ' - ' + c.role : '') + '*\n> *' + (c.invite || '') + '*')
    ]) }, { quoted: m })
  } catch (e) {
    return conn.sendMessage(m.chat, { text: box(['*⌗╏حصلــت مشكلــة : ' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
  }
}

handler.help = ['قنوات']
handler.tags = ['main']
handler.command = ['قنوات', 'channels', 'قناتو']
export default handler
