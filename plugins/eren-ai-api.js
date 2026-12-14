// plugins/eren-ai-api.js — AI chat, voices through api.vexeldev.bond
import axios from 'axios'

const BASE = 'https://api.vexeldev.bond'
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
const box = (lines) => [D, ...lines, D, F, D].join('\n')

const MODELS = { 'deepai': 'std', 'gptfree': 'gpt6', 'فري': 'gpt6', 'mathai': 'std', 'غوكو': 'std', 'غوغو': 'std', 'تس': 'std' }
const VOICES = { 'tts': '', 'انطق11': '', 'تيكس': '' }

let handler = async (m, { conn, text, command }) => {
  const prompt = String(text || '').trim()
  try {
    if (VOICES[command] !== undefined) {
      if (!prompt) return conn.sendMessage(m.chat, { text: box(['*⌗╏ابعت النــص مــع الأمــر*']) }, { quoted: m })
      await conn.sendMessage(m.chat, { text: box(['*⌗╏بسجــل الصــوت...*']) }, { quoted: m })
      const r = await axios.get(BASE + '/api/voices/all', { params: { text: prompt, voice: 'Goku' }, timeout: 60000, responseType: 'arraybuffer' })
      const buf = Buffer.from(r.data)
      if (!buf.length) throw new Error('empty audio')
      return conn.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', fileName: 'voice.mp3' }, { quoted: m })
    }

    const model = MODELS[command] || 'std'
    if (!prompt) return conn.sendMessage(m.chat, { text: box(['*⌗╏ابعت ســؤالك مــع الأمــر*']) }, { quoted: m })
    const r = await axios.get(BASE + '/api/ai-chat/chat', { params: { model, prompt }, timeout: 60000 })
    const d = r.data || {}
    if (d.success === false) throw new Error(d.error || 'error')
    return conn.sendMessage(m.chat, { text: box(['*⌗╏' + (d.reply || 'مفيش رد') + '*']) }, { quoted: m })
  } catch (e) {
    return conn.sendMessage(m.chat, { text: box(['*⌗╏حصلــت مشكلــة : ' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
  }
}

handler.help = ['deepai <prompt>', 'tts <text>']
handler.tags = ['ai', 'tools']
handler.command = ['deepai', 'gptfree', 'فري', 'mathai', 'غوكو', 'غوغو', 'تس']
export default handler
