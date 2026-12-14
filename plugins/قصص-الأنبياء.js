import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { tryMeta } from '../core/meta.js'

const BASE = 'https://www.islamweb.net'
const ROOT = `${BASE}/ar/library`
const CATEGORY_ID = '32265'
const SECTIONS = [
  { id: '32265', title: 'قصــص الأنبيــاء', kind: 'category' },
  { id: '55', title: 'سيرة وشمائل وغزوات النبي', kind: 'books' },
  { id: '58', title: 'تاريخ وسير وقصص الصحابة', kind: 'books' },
]
const UA = 'Mozilla/5.0 (WhatsApp Bot; +https://www.islamweb.net/ar/library)'
const MAX_TEXT = 6500

// ───────────── الزخرفة الموحدة ─────────────
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const E = ''
const L = (t, e = E) => `\u200f*⌗╏${t}*`
const KV = (k, v, e = E) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const box = (...lines) => [SEP, ...lines, SEP].join('\n')
const rowTitle = t => { const p = String(t).replace(/\u0640/g, ''); return p.length <= 20 ? `⌗╏${t}` : `⌗╏${p.slice(0, 18)}…` }
const row = (id, title, extra = '') => {
  const full = String(title).trim()
  return { id, title: rowTitle(full), description: (full.replace(/\u0640/g, '').length > 20 ? full : extra).slice(0, 70) || undefined }
}

async function fetchHtml(url) {
  // إسلام ويب قد يعيد 500 لبعض طلبات HTTPS، بينما نسخة HTTP المحوّلة
  // تعمل بشكل طبيعي. نجرب الرابط الأصلي ثم البديل قبل إرجاع الخطأ.
  const candidates = [url]
  if (/^https:\/\//i.test(url)) candidates.push(url.replace(/^https:\/\//i, 'http://'))
  let lastStatus = 0
  let lastError = null
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const candidate of candidates) {
      try {
        const response = await fetch(candidate, {
          headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'ar,en;q=0.9' },
          redirect: 'follow',
          signal: AbortSignal.timeout(30000),
        })
        if (response.ok) return response.text()
        lastStatus = response.status
      } catch (error) {
        lastError = error
      }
    }
    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)))
  }
  if (lastStatus) throw new Error(`HTTP ${lastStatus}`)
  throw new Error(lastError?.message || 'معرفنــاش نتوصّــل بموقع إســلام ويــب')
}

function decodeHtml(value = '') {
  return String(value)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&amp;/gi, '&')
}

function clean(value = '') {
  return decodeHtml(String(value).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function idFromHref(href) {
  const match = String(href).match(/\/library\/content\/(\d+)\/(\d+)/)
  return match ? { book: match[1], page: match[2] } : null
}

function pageUrl(categoryId, page = 1) {
  return `${ROOT}/index.php?page=listing&bk_no=-1&ID=${categoryId}&order=&pageno=${page}`
}

async function getProphets() {
  const html = await fetchHtml(`${ROOT}/index.php?page=listing&ID=${CATEGORY_ID}`)
  const rows = []
  const seen = new Set()
  for (const match of html.matchAll(/<a[^>]+href=["']([^"']*page=listing[^"']*ID=(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const id = match[2]
    const title = clean(match[3])
    if (!title || seen.has(id) || id === CATEGORY_ID || id === '32228') continue
    if (/^(آدم|إدريس|نوح|هود|صالح|شعيب|إبراهيم|لوط|إسحاق|إسماعيل|يعقوب|يوسف|أيوب|موسى|هارون|داود|سليمان|يونس|زكريا|يحيى|عيسى|ذو الكفل|اليسع|الأسباط)/.test(title)) {
      seen.add(id)
      rows.push({ id, title })
    }
  }
  if (!rows.length) throw new Error('معرفنــاش نستخرــج قايمــة الأنبيــاء مــن الموقــع')
  return rows
}

async function getResults(categoryId, page = 1) {
  const html = await fetchHtml(pageUrl(categoryId, page))
  const results = []
  const seen = new Set()
  for (const match of html.matchAll(/<a[^>]+href=["']([^"']*\/library\/content\/\d+\/\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const ref = idFromHref(match[1])
    if (!ref || seen.has(`${ref.book}/${ref.page}`)) continue
    const title = clean(match[2]).replace(/\s+/g, ' ')
    if (!title || title.length < 2) continue
    seen.add(`${ref.book}/${ref.page}`)
    results.push({ ...ref, title: title.slice(0, 180) })
  }
  const pages = [...html.matchAll(/pageno=(\d+)/gi)].map(x => Number(x[1])).filter(Number.isInteger)
  const maxPage = pages.length ? Math.max(...pages, page) : page
  return { results: results.slice(0, 20), page, maxPage }
}

async function getBooks(subject, page = 1) {
  const html = await fetchHtml(`${ROOT}/index.php?page=bookslist&subject=${encodeURIComponent(subject)}&pageno=${page}`)
  const books = []
  const seen = new Set()
  for (const match of html.matchAll(/<a[^>]+href=["']([^"']*\/library\/content\/(\d+)\/1[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = clean(match[3]).replace(/\s+/g, ' ')
    const book = match[2]
    if (!title || seen.has(book) || /المكتبة|التالي|السابق/.test(title)) continue
    const range = match[1].match(/idfrom=(\d+)&idto=(\d+)/i)
    seen.add(book)
    books.push({ book, title: title.slice(0, 120), from: range?.[1] || '1', to: range?.[2] || '2000' })
  }
  const pages = [...html.matchAll(/pageno=(\d+)/gi)].map(x => Number(x[1])).filter(Number.isInteger)
  return { books: books.slice(0, 20), page, maxPage: pages.length ? Math.max(...pages, page) : page }
}

async function getBookContents(book, from, to, page = 1) {
  const start = Number(from) + ((page - 1) * 100)
  const end = Math.min(Number(to), start + 99)
  const html = await fetchHtml(`${ROOT}/index.php?page=bookcontents&idfrom=${start}&idto=${end}&bk_no=${book}&ID=1`)
  const results = []
  const seen = new Set()
  for (const match of html.matchAll(/<a[^>]+href=["']([^"']*\/library\/content\/(\d+)\/(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const ref = idFromHref(match[1]); const title = clean(match[4]).replace(/\s+/g, ' ')
    if (!ref || !title || seen.has(`${ref.book}/${ref.page}`) || title.length < 2) continue
    seen.add(`${ref.book}/${ref.page}`); results.push({ ...ref, title: title.slice(0, 160) })
  }
  return { results: results.slice(0, 20), page, maxPage: Math.max(1, Math.ceil((Number(to) - Number(from) + 1) / 100)), from, to }
}

async function getStory(book, page) {
  const html = await fetchHtml(`${ROOT}/content/${book}/${page}/`)
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = clean(titleMatch?.[1] || '').replace(/^إسلام ويب\s*[-–]\s*/i, '').slice(0, 240)
  const bodyMatch = html.match(/<div[^>]+class=["'][^"']*bookcontent-dic[^"']*["'][^>]*id=["']pagebody["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)
  const body = clean(bodyMatch?.[1] || '')
  if (!body) throw new Error('معرفنــاش نستخرــج نــص القصــة مــن الموقــع')
  const next = html.match(/class=["'][^"']*topnextbutton[^"']*["'][^>]*href=["']([^"']+)/i)?.[1]
  const previous = html.match(/class=["'][^"']*topprevbutton[^"']*["'][^>]*href=["']([^"']+)/i)?.[1]
  return { title, body, next: idFromHref(next), previous: idFromHref(previous) }
}

function trimText(value, max = MAX_TEXT) {
  return value.length <= max ? value : `${value.slice(0, max)}\n\n…`
}

// ───────────── إرسال القوائم ─────────────
async function sendButtons(conn, m, bodyLines, rows, btnTitle = '⌗╏اختــيار') {
  const bodyText = box(...bodyLines)
  const sections = [{ title: '⌗╏الاختــيارات', rows: rows.slice(0, 25) }]
  try {
    const msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            header: { title: 'المكتبــة الإسلاميــة', hasMediaAttachment: false },
            body: { text: bodyText },
            footer: { text: '⌗╏𝗂᥉ᥣᥲmᥕᥱᑲ.ᥒᥱ𝗍' },
            nativeFlowMessage: { buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: btnTitle, sections }) }] }
          }
        }
      }
    }, { userJid: conn.user.jid, quoted: m })
    return await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch (e) {
    console.error('islamweb-qisas] مشكلــة في القايمــة:', e.message)
    // نسخة نصية احتياطية: كل خيار مع أمره
    const lines = [bodyText, '', ...rows.map((r, i) => `*${i + 1}.* ${r.title}\n${r.id}`)]
    return m.reply(lines.join('\n'))
  }
}

function pageRows(prefix, categoryId, current, maxPage) {
  const rows = []
  if (current > 1) rows.push({ id: `${prefix}qisas_page ${categoryId} ${current - 1}`, title: 'الصفحة اللي فاتت' })
  if (current < maxPage) rows.push({ id: `${prefix}qisas_page ${categoryId} ${current + 1}`, title: 'الصفحة الجاية' })
  return rows
}

const bad = t => box(L(t, '️'))

const handler = async (m, { conn, args = [], text = '', command = '', usedPrefix = '.' }) => {
  const prefix = usedPrefix || '.'
  const input = (String(text || '').trim() || args.join(' ')).trim()
  try {
    if (command === 'qisas_section') {
      const section = SECTIONS.find(item => item.id === args[0])
      if (!section) return m.reply(bad('القســم غلــط'))
      if (section.kind === 'category') {
        const prophets = await getProphets()
        return sendButtons(conn, m, [L(section.title), Q('اختــار النبــي أو الشخــصية')], prophets.map(item => row(`${prefix}qisas_prophet ${item.id}`, item.title)))
      }
      const data = await getBooks(section.id, 1)
      const rows = data.books.map(item => row(`${prefix}qisas_book ${item.book} ${item.from} ${item.to}`, item.title))
      if (data.page < data.maxPage) rows.push({ id: `${prefix}qisas_books ${section.id} 2`, title: 'كتب تانية' })
      return sendButtons(conn, m, [L(section.title), Q('اختــار الكتــاب')], rows)
    }

    if (command === 'qisas_books') {
      const subject = args[0]; const page = Math.max(1, Number(args[1] || 1))
      if (!/^\d+$/.test(subject || '') || !Number.isInteger(page)) return m.reply(bad('بيانــات الكــتب غيــر صحيــحة'))
      const data = await getBooks(subject, page)
      const rows = data.books.map(item => row(`${prefix}qisas_book ${item.book} ${item.from} ${item.to}`, item.title))
      if (page > 1) rows.push({ id: `${prefix}qisas_books ${subject} ${page - 1}`, title: 'الكتــب الســابقة' })
      if (page < data.maxPage) rows.push({ id: `${prefix}qisas_books ${subject} ${page + 1}`, title: 'كتب تانية' })
      return sendButtons(conn, m, [L('الكــتب'), KV('الصــفحة', page)], rows)
    }

    if (command === 'qisas_book' || command === 'qisas_bpage') {
      const book = args[0]; const from = args[1]; const to = args[2]; const page = command === 'qisas_bpage' ? Number(args[3] || 1) : 1
      if (!/^\d+$/.test(book || '') || !/^\d+$/.test(from || '') || !/^\d+$/.test(to || '') || !Number.isInteger(page)) return m.reply(bad('بيانــات الكــتاب غيــر صحيــحة'))
      const data = await getBookContents(book, from, to, page)
      const rows = data.results.map(item => row(`${prefix}qisas_read ${item.book} ${item.page}`, item.title))
      if (page > 1) rows.push({ id: `${prefix}qisas_bpage ${book} ${from} ${to} ${page - 1}`, title: 'الفصــول الســابقة' })
      if (page < data.maxPage) rows.push({ id: `${prefix}qisas_bpage ${book} ${from} ${to} ${page + 1}`, title: 'الفصــول الجايــة' })
      return sendButtons(conn, m, [L('فهرس الكتــاب'), KV('الصــفحة', page)], rows)
    }

    if (command === 'qisas_prophet') {
      const categoryId = args[0]
      if (!/^\d+$/.test(categoryId || '')) return m.reply(bad('اختــيار النــبي غيــر صحــيح'))
      const data = await getResults(categoryId, 1)
      const rows = data.results.map(item => row(`${prefix}qisas_read ${item.book} ${item.page}`, item.title))
      rows.push(...pageRows(prefix, categoryId, data.page, data.maxPage))
      return sendButtons(conn, m, [L('نتايــج قصــص الأنبيــاء'), KV('الصــفحة', data.page)], rows)
    }

    if (command === 'qisas_page') {
      const categoryId = args[0]
      const page = Math.max(1, Number(args[1] || 1))
      if (!/^\d+$/.test(categoryId || '') || !Number.isInteger(page)) return m.reply(bad('بيانــات الصــفحة غيــر صحيــحة'))
      const data = await getResults(categoryId, page)
      const rows = data.results.map(item => row(`${prefix}qisas_read ${item.book} ${item.page}`, item.title))
      rows.push(...pageRows(prefix, categoryId, data.page, data.maxPage))
      return sendButtons(conn, m, [L('النتــائج'), KV('الصــفحة', data.page)], rows)
    }

    if (command === 'qisas_read') {
      const book = args[0]
      const page = args[1]
      if (!/^\d+$/.test(book || '') || !/^\d+$/.test(page || '')) return m.reply(bad('رابــط القــصة غيــر صحــيح'))
      const story = await getStory(book, page)
      const rows = []
      if (story.previous) rows.push({ id: `${prefix}qisas_read ${story.previous.book} ${story.previous.page}`, title: 'الصفحة اللي فاتت' })
      if (story.next) rows.push({ id: `${prefix}qisas_read ${story.next.book} ${story.next.page}`, title: 'الصفحة الجاية' })
      rows.push({ id: `${prefix}قصص-الأنبياء`, title: 'رجــوع للأقســام' })
      const storyUrl = `${BASE}/ar/library/content/${book}/${page}/`
      const metaOk = await tryMeta(conn, m.chat, r => {
        r.markdown(`** ${story.title}**`)
        r.citedText([
          { text: `${trimText(story.body, 2800)} ` },
          { cite: { id: 1, url: storyUrl, title: story.title, name: 'islamweb.net', sources: [{ source_type: 'THIRD_PARTY', source_display_name: story.title, source_subtitle: 'islamweb.net', source_url: storyUrl }] } },
        ])
        r.sources([{ name: story.title, subtitle: 'islamweb.net', url: storyUrl }])
        r.linkText('', 'اقــرأ الصــفحة كامــلة في المــوقع', storyUrl)
        const pills = []
        if (story.previous) pills.push(`${prefix}qisas_read ${story.previous.book} ${story.previous.page}`)
        if (story.next) pills.push(`${prefix}qisas_read ${story.next.book} ${story.next.page}`)
        pills.push(`${prefix}قصــص-الأنبيـــاء`)
        r.suggestions(pills)
      }, { quoted: m })
      if (!metaOk) await m.reply(`${box(L(story.title))}\n\n${trimText(story.body)}\n${SEP}\n${KV('الــرابط', `${BASE}/ar/library/content/${book}/${page}/`)}\n${SEP}`)
      return sendButtons(conn, m, [L('تنقّــل جــوه الكتــاب')], rows)
    }

    const first = input.split(/\s+/)[0].toLowerCase()
    if (!input || ['قصص-الأنبياء', 'قصص_الأنبياء', 'qisas', 'سيرة', 'السيرة'].includes(first) || ['قصص-الأنبياء', 'قصص_الأنبياء', 'qisas', 'سيرة', 'السيرة'].includes(command)) {
      return sendButtons(conn, m, [L('مكتبــة إســلام ويــب'), Q('اختــار القســم اللي عــايز تتصفــحه')], SECTIONS.map(item => row(`${prefix}qisas_section ${item.id}`, item.title)))
    }
    return m.reply(box(L('اكتب الأمــر وبعدهــا اختــار مــن القايمــة'), KV('مثــال', `${prefix}قصــص-الأنبيـــاء`)))
  } catch (error) {
    console.error('[islamweb-qisas]', error)
    return m.reply(box(L('معرفنــاش نجيــب قصــص الأنبيــاء', '️'), Q(error.message)))
  }
}

handler.command = ['قصص-الأنبياء', 'قصص_الأنبياء', 'qisas', 'سيرة', 'السيرة', 'qisas_section', 'qisas_books', 'qisas_book', 'qisas_bpage', 'qisas_prophet', 'qisas_page', 'qisas_read']
handler.help = ['قصص-الأنبياء']
handler.tags = ['islamic', 'library']
export default handler
