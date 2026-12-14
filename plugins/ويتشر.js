// plugins/ويتشر.js — API-backed: https://api.vexeldev.bond/api/download/witcher
// The old witcher scraper was removed.
import axios from 'axios'

const API = 'https://api.vexeldev.bond/api/download/witcher'
const D = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const F = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
const state = new Map()
const box = (lines) => [D, ...lines, D, F, D].join('\n')

async function call(params) {
  const r = await axios.get(API, { params, timeout: 45000 })
  const d = r.data || {}
  if (d.success === false) throw new Error(d.error || 'API error')
  return d
}

let handler = async (m, { conn, text, command }) => {
  const key = m.chat
  const q = String(text || '').trim()
  const st = state.get(key) || {}
  const idx = /^\d+$/.test(q) ? parseInt(q, 10) - 1 : -1
  try {
    if (st.stage === 'servers') {
      const pick = (st.servers || [])[idx]
      if (!pick) return conn.sendMessage(m.chat, { text: box(['*⌗╏اختــار رقــم السيرفــر*']) }, { quoted: m })
      const d = await call({ stage: 'link', name: st.name, ep: st.ep, server: pick.server })
      state.delete(key)
      const dl = d.download || {}
      return conn.sendMessage(m.chat, { text: box([
        '*⌗╏' + st.name + ' — ' + st.ep + '*',
        '*⌗╏السيرفــر : ' + pick.server + (pick.quality ? ' - ' + pick.quality : '') + '*',
        '*⌗╏الحجــم : ' + (dl.size || '') + '*',
        '*⌗╏اللينــك :*',
        '> *' + (dl.url || d.source_link || pick.link) + '*'
      ]) }, { quoted: m })
    }
    if (st.stage === 'episodes') {
      const ep = (st.episodes || [])[idx]
      if (!ep) return conn.sendMessage(m.chat, { text: box(['*⌗╏اختــار رقــم الحلقــة*']) }, { quoted: m })
      const d = await call({ stage: 'episode', name: st.name, ep: ep.id })
      const servers = d.servers || []
      state.set(key, { stage: 'servers', servers, name: st.name, ep: ep.id })
      return conn.sendMessage(m.chat, { text: box([
        '*⌗╏' + st.name + ' — ' + ep.name + '*',
        '*⌗╏السيرفــرات المتاحــة*',
        ...servers.map((x, i) => '*⌗╏' + (i + 1) + ') ' + x.server + (x.quality ? ' - ' + x.quality : '') + (x.host ? ' - ' + x.host : '') + '*'),
        '*⌗╏اختــار بــ : .ويتشر 1*'
      ]) }, { quoted: m })
    }
    if (st.stage === 'list') {
      const pick = (st.results || [])[idx]
      if (!pick) return conn.sendMessage(m.chat, { text: box(['*⌗╏اختــار رقــم مــن القايمــة*']) }, { quoted: m })
      const d = await call({ stage: 'series', name: pick.name })
      const episodes = d.episodes || []
      state.set(key, { stage: 'episodes', episodes, name: pick.name })
      const s = d.series || {}
      return conn.sendMessage(m.chat, { text: box([
        '*⌗╏' + (s.name || pick.name) + '*',
        '*⌗╏الحلقــات : ' + episodes.length + '*',
        ...episodes.slice(0, 10).map((x, i) => '*⌗╏' + (i + 1) + ') ' + x.name + '*'),
        '*⌗╏اختــار بــ : .ويتشر 1*'
      ]) }, { quoted: m })
    }
    if (!q) return conn.sendMessage(m.chat, { text: box(['*⌗╏.ويتشر <اســم الانمــي>*']) }, { quoted: m })
    await conn.sendMessage(m.chat, { text: box(['*⌗╏بــدور...*']) }, { quoted: m })
    const d = await call({ stage: 'search', q })
    const results = d.results || []
    if (!results.length) return conn.sendMessage(m.chat, { text: box(['*⌗╏مفيــش نتايــج*']) }, { quoted: m })
    state.set(key, { stage: 'list', results })
    return conn.sendMessage(m.chat, { text: box([
      '*⌗╏نتايــج البحــث : ' + results.length + '*',
      ...results.slice(0, 10).map((x, i) => '*⌗╏' + (i + 1) + ') ' + x.name + (x.type ? ' - ' + x.type : '') + '*'),
      '*⌗╏اختــار بــ : .ويتشر 1*'
    ]) }, { quoted: m })
  } catch (e) {
    return conn.sendMessage(m.chat, { text: box(['*⌗╏حصلــت مشكلــة : ' + (e && e.message ? e.message : 'error') + '*']) }, { quoted: m })
  }
}

handler.help = ['ويتشر <name>']
handler.tags = ['movies', 'anime']
handler.command = ['ويتشر', 'ويتشر-قسم', 'بحث-قسم', 'اختيار-انمي-ويتشر', 'اختيار-حلقة-ويتشر', 'تحميل-حلقة', 'حلقات-ويتشر']
export default handler
