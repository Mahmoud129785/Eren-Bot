// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('../../core/eren-follow.js').then((m) => m.followSoon('core/eren-pics.js')).catch(() => {}) } catch {}
// core/eren-pics.js — مصادر صور ثابتة (كلها مصادر بتشتغل من غير مفاتيح)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
const CACHE = new Map()
const TTL = 10 * 60 * 1000

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

async function json(url, ms = 15000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, signal: ctl.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally { clearTimeout(t) }
}

async function text(url, ms = 15000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, signal: ctl.signal })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.text()
  } finally { clearTimeout(t) }
}

export async function bingImages(query, want = 20) {
  const key = 'b:' + query
  const hit = CACHE.get(key)
  if (hit && Date.now() - hit.at < TTL && hit.urls.length) return hit.urls
  const html = await text(`https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2&first=1`)
  const urls = [...html.matchAll(/murl&quot;:&quot;(https?:[^&"]+)/g)].map((m) => m[1].replace(/\\u0026/g, '&'))
  const clean = [...new Set(urls)].filter((u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u)).slice(0, want)
  if (!clean.length) throw new Error('مفيش نتايج للبحث ده')
  CACHE.set(key, { urls: clean, at: Date.now() })
  return clean
}

export async function githubList(path) {
  const arr = await json('https://raw.githubusercontent.com/BrunoSobrino/TheMystic-Bot-MD/master/src/JSON/' + path)
  if (!Array.isArray(arr) || !arr.length) throw new Error('القائمة فاضية')
  return pick(arr)
}

export async function nekoList(file) {
  const t = await text('https://raw.githubusercontent.com/ArugaZ/grabbed-results/main/random/anime/' + file)
  const arr = t.split('\n').map((x) => x.trim()).filter(Boolean)
  if (!arr.length) throw new Error('القائمة فاضية')
  return pick(arr)
}

export async function nekosBest(kind) {
  const j = await json('https://nekos.best/api/v2/' + kind)
  const url = j?.results?.[0]?.url
  if (!url) throw new Error('مفيش صورة')
  return url
}

export async function nekosLife(kind) {
  const j = await json('https://nekos.life/api/v2/img/' + kind)
  if (!j?.url) throw new Error('مفيش صورة')
  return j.url
}

export async function oneBing(query) {
  const list = await bingImages(query, 20)
  return pick(list)
}
