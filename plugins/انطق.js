// plugins/انطق.js - pick a voice, then speak. Speech from /api/voices/all
import axios from 'axios'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

const API = 'https://api.vexeldev.bond/api/voices/all'
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
const box = (lines) => [D, ...lines, D, F, D].join('\n')
const P = '.'
const MAX_ROWS = 20

async function library() {
  const r = await axios.get(API, { timeout: 25000 })
  const d = r.data || {}
  if (d.success === false) throw new Error(d.error || 'error')
  return d.items || []
}

async function picker(conn, m, voices, text) {
  const rows = voices.slice(0, MAX_ROWS).map((v, i) => ({
    header: '*\u2317\u2571' + (i + 1) + '*',
    title: String(v.name || '').slice(0, 24),
    description: (v.kind || '') + (v.lang ? ' - ' + v.lang : ''),
    id: P + '\u0627\u0646\u0637\u0642 ' + v.name + ' | ' + text
  }))
  const msg = {
    viewOnceMessage: { message: { interactiveMessage: {
      body: { text: box(['*\u2317\u2571\u0627\u062e\u062a\u0627\u0631 \u0627\u0644\u0635\u0648\u062a*', '*\u2317\u2571\u0627\u0644\u0646\u0635 : ' + text.slice(0, 60) + '*']) },
      footer: { text: 'MADE BY Johan' },
      header: { title: D, subtitle: '', hasMediaAttachment: false },
      nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: '\u2317\u2571\u0627\u0644\u0623\u0635\u0648\u0627\u062a', sections: [{ title: '\u2317\u2571\u0645\u0643\u062a\u0628\u0629 \u0627\u0644\u0623\u0635\u0648\u0627\u062a', rows }] }) }] }
    } } }
  }
  const built = generateWAMessageFromContent(m.chat, msg, { userJid: conn.user.jid, quoted: m })
  await conn.relayMessage(m.chat, built.message, { messageId: built.key.id })
}

let handler = async (m, { conn, text }) => {
  const raw = String(text || '').trim()
  if (!raw) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0627\u0643\u062a\u0628 : .\u0627\u0646\u0637\u0642 \u0627\u0644\u0646\u0635*']) }, { quoted: m })
  const sep = raw.indexOf('|')
  if (sep > -1) {
    const voice = raw.slice(0, sep).trim()
    const say = raw.slice(sep + 1).trim()
    if (!voice || !say) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0627\u062e\u062a\u064a\u0627\u0631 \u063a\u064a\u0631 \u0645\u0643\u062a\u0645\u0644*']) }, { quoted: m })
    try {
      const r = await axios.get(API, { params: { text: say, voice }, timeout: 60000, responseType: 'arraybuffer' })
      const buf = Buffer.from(r.data)
      if (!buf.length) throw new Error('empty audio')
      return conn.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', fileName: 'voice.mp3' }, { quoted: m })
    } catch (e) {
      return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
    }
  }
  try {
    const voices = await library()
    if (!voices.length) return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571\u0645\u0641\u064a\u0634 \u0623\u0635\u0648\u0627\u062a*']) }, { quoted: m })
    try { return await picker(conn, m, voices, raw) }
    catch (e) {
      const lines = ['*\u2317\u2571\u0627\u062e\u062a\u0627\u0631 \u0627\u0644\u0635\u0648\u062a*']
      for (const v of voices.slice(0, MAX_ROWS)) lines.push('*\u2317\u2571.\u0627\u0646\u0637\u0642 ' + v.name + ' | ' + raw.slice(0, 30) + '*')
      return conn.sendMessage(m.chat, { text: box(lines) }, { quoted: m })
    }
  } catch (e) {
    return conn.sendMessage(m.chat, { text: box(['*\u2317\u2571' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
  }
}

handler.help = ['\u0627\u0646\u0637\u0642 <\u0627\u0644\u0646\u0635>']
handler.tags = ['tts']
handler.command = ['\u0627\u0646\u0637\u0642', 'speak']
export default handler
