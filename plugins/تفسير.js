import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { tryMeta } from '../core/meta.js'

const BASE = 'https://tafsir.app'
const REV = '20261013a'
const cache = new Map()
let homeCache = null

// ───────────── الزخرفة الموحدة ─────────────
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const E = ''
const L = (t, e = E) => `\u200f*⌗╏${t}*`
const KV = (k, v, e = E) => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const box = (...lines) => [SEP, ...lines, FOOT, SEP].join('\n')
const rowTitle = t => { const p = String(t).replace(/\u0640/g, ''); return p.length <= 20 ? `⌗╏${t}` : `⌗╏${p.slice(0, 18)}…` }

const sourceAliases = {
  'ابن كثير': 'ibn-katheer', 'ابن کثیر': 'ibn-katheer', 'ابن عثيمين': 'ibn-uthaymeen',
  'الطبري': 'tabari', 'القرطبي': 'qurtubi', 'البغوي': 'baghawi', 'السعدي': 'saadi',
  'الجلالين': 'jalalayn', 'الرازي': 'alrazi', 'الشوكاني': 'fath-alqadeer',
  'التفسير الميسر': 'muyassar', 'الميسر': 'muyassar', 'القرآن': 'quran',
}

async function getJson(path) {
  const url = `${BASE}${path}`
  if (cache.has(url)) return cache.get(url)
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = await response.json()
  cache.set(url, data)
  return data
}

async function getHome() {
  if (homeCache) return homeCache
  const response = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  homeCache = await response.text()
  return homeCache
}

function stripHtml(value = '') {
  return value.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

function arToEn(value) {
  return String(value).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776))
}

function normalize(value) {
  return String(value || '').replace(/[ًٌٍَُِّْـٰ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').trim().toLowerCase()
}

async function getQuran() {
  return getJson(`/sources/quran.json?json_rev=${REV}`)
}

async function getSources() {
  return getJson(`/sources/sources.json?json_rev=${REV}`)
}

async function sectionLinks(sectionId) {
  const home = await getHome()
  const marker = new RegExp(`id=(?:"|')?${sectionId}-grp(?:"|')?`)
  const start = home.search(marker)
  if (start < 0) throw new Error(`القسم غير موجود: ${sectionId}`)
  const rest = home.slice(start)
  const next = rest.slice(1).search(/id=(?:"|')?[a-z0-9-]+-grp(?:"|')?/i)
  const html = next < 0 ? rest : rest.slice(0, next + 1)
  return [...html.matchAll(/<a[^>]*data-src=([\w-]+)[^>]*>([\s\S]*?)<\/a>/g)].map(match => ({
    id: match[1],
    name: stripHtml(match[2]).replace(/\s+/g, ' ').trim(),
  }))
}

function getSuwarFromHome(home) {
  const match = home.match(/window\.APP_DATA=\{suwar:(\[.*?\]),mushaf_pgs:/s)
  if (!match) throw new Error('تعذر قراءة قائمة السور')
  return JSON.parse(match[1])
}

function sourceTitle(slug, sources) {
  const item = sources?.[slug]
  return item?.short_name || item?.الاسم || slug
}

async function sourceCatalog() {
  const [home, sources] = await Promise.all([getHome(), getSources()])
  const groups = []
  const regex = /<h3[^>]*>([^<]+)<\/h3>[\s\S]*?<div\s+class=(?:"|')?list-group(?:"|')?[^>]*>([\s\S]*?)(?=<h3|<\/div><\/div>)/g
  let match
  while ((match = regex.exec(home))) {
    const items = [...match[2].matchAll(/data-src=([\w-]+)/g)].map(x => ({ id: x[1], name: sourceTitle(x[1], sources) }))
    if (items.length) groups.push({ category: stripHtml(match[1]), items })
  }
  return { groups, sources }
}

function resolveSource(value, sources) {
  const input = normalize(value)
  if (!input) return 'ibn-katheer'
  if (sourceAliases[input]) return sourceAliases[input]
  const found = Object.entries(sources || {}).find(([id, item]) => normalize(id) === input || normalize(item.short_name) === input || normalize(item.الاسم) === input)
  return found?.[0] || value
}

function findSurah(input, suwar) {
  const n = Number(arToEn(input))
  if (Number.isInteger(n) && n >= 1 && n <= 114) return { number: n, name: suwar[n - 1][1], verses: suwar[n - 1][0] }
  const wanted = normalize(input)
  const found = suwar.findIndex(x => normalize(x[1]) === wanted || normalize(x[1]).includes(wanted))
  if (found < 0) throw new Error(`السورة غير موجودة: ${input}`)
  return { number: found + 1, name: suwar[found][1], verses: suwar[found][0] }
}

async function tafsirAyah(source, surah, ayah) {
  const data = await getJson(`/get.php?src=${encodeURIComponent(source)}&s=${surah}&a=${ayah}`)
  return { ...data, text: stripHtml(data.data || ''), url: `${BASE}/${source}/${surah}/${ayah}` }
}

async function dictionaryWord(source, word) {
  const data = await getJson(`/get_word.php?src=${encodeURIComponent(source)}&w=${encodeURIComponent(word)}`)
  return { text: stripHtml(data.data || ''), url: `${BASE}/${source}/${encodeURIComponent(word)}` }
}

function locateAyah(globalId, suwar) {
  let left = globalId
  for (let i = 0; i < suwar.length; i++) {
    if (left <= suwar[i][0]) return { number: i + 1, name: suwar[i][1], ayah: left }
    left -= suwar[i][0]
  }
  throw new Error('رقم الآية العام غير صحيح')
}

// نص طويل: يُقص ويُرفق الرابط
function limitMessage(value, max = 7000) {
  const text = String(value || '')
  return text.length <= max ? text : `${text.slice(0, max)}\n\n…`
}

// رد منسق: ترويسة + متن (اختياري) + رابط
function answer(headLines, body, url) {
  const lines = [...headLines, ...(body ? ['', body] : []), ...(url ? ['', KV('الــرابط', url)] : [])]
  return limitMessage([SEP, ...lines].join('\n'), 6500) + `\n${FOOT}\n${SEP}`
}


// رد منسق بصيغة ميتا: الآية + التفسير مع استشهاد ومصدر ورابط واقتراحات (يعيد true عند النجاح)
async function metaTafsir(conn, m, { sourceName, ref, ayah, text, url, surah, n, source, prefix }) {
  const body = String(text || 'لا توجــد مــادة').slice(0, 2500)
  const cmd = (a) => `${prefix}تفسير آيــة ${surah} ${a} ${source}`
  return tryMeta(conn, m.chat, r => {
    r.markdown(`** ${sourceName}** — ${ref}`)
    if (ayah) r.markdown(`**${ayah}**`)
    r.citedText([
      { text: `${body} ` },
      { cite: { id: 1, url, title: `${sourceName} - ${ref}`, name: 'tafsir.app', sources: [{ source_type: 'THIRD_PARTY', source_display_name: sourceName, source_subtitle: ref, source_url: url }] } },
    ])
    r.sources([{ name: sourceName, subtitle: ref, url }])
    r.linkText('', 'افــتح التفــسير في المــوقع', url)
    r.suggestions([cmd(Number(n) + 1), ...(Number(n) > 1 ? [cmd(Number(n) - 1)] : []), `${prefix}تفسير`])
  }, { quoted: m })
}

// ───────────── إرسال القوائم ─────────────
async function sendList(conn, chatId, quoted, bodyLines, sections, btnTitle) {
  const bodyText = box(...bodyLines)
  try {
    const btn = {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title: btnTitle, sections })
    }
    const msg = generateWAMessageFromContent(chatId, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text: bodyText },
            nativeFlowMessage: { buttons: [btn] }
          }
        }
      }
    }, { userJid: conn.user.jid, quoted })
    return conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })
  } catch (e) {
    console.error('SendList Error:', e.message)
    // نسخة نصية احتياطية
    const lines = [bodyText, '']
    sections.forEach(sec => {
      lines.push(`*${sec.title}*`)
      sec.rows.forEach(r => lines.push(`${r.title}`))
    })
    return conn.sendMessage(chatId, { text: lines.join('\n') }, { quoted })
  }
}

// ───────────── المعالج الرئيسي ─────────────
const handler = async (m, { conn, args = [], text = '', command = '', usedPrefix = '.' }) => {
  const prefix = usedPrefix || '.'
  let input = (String(text || '').trim() || args.join(' ')).trim()

  // أوامر الأزرار تصل كـ تفسير_xxx فنحولها إلى xxx
  if (/^تفسير_/.test(command)) input = `${command.slice(6)} ${input}`.trim()

  try {
    // القائمة الرئيسية
    if (!input || input === 'القائمة' || input === 'تفسير') {
      const sections = [{
        title: '⌗╏أقســام التفــسير والقــرآن',
        rows: [
          { id: `${prefix}تفسير_مصادر`, title: '⌗╏المصــادر والتفــاسير', description: 'عــرض كل المصــادر المتــاحة' },
          { id: `${prefix}تفسير_أقسام`, title: '⌗╏الأقــسام والعــلوم', description: 'علــوم القــرآن والمــصاحف والمــعاجم' },
          { id: `${prefix}تفسير_بحث`, title: '⌗╏بحــث في القــرآن', description: 'البــحث عن كلــمة في الآيــات' },
          { id: `${prefix}تفسير_آية`, title: '⌗╏تفســير آيــة', description: 'اخــتر الســورة والآيــة والمــصدر' },
        ]
      }]
      return sendList(conn, m.chat, m, [L('أهــلاً بك في البــاحث القــرآني'), Q('اختــار القســم اللي عــايزه')], sections, '⌗╏القــائمة الرئــيسية')
    }

    // 1. المصادر
    if (input === 'مصادر') {
      const catalog = await sourceCatalog()
      const sections = catalog.groups.map(g => ({
        title: `⌗╏${g.category}`.slice(0, 24),
        rows: g.items.slice(0, 10).map(item => ({
          id: `${prefix}تفسير_اختيار_المصدر ${item.id}`,
          title: rowTitle(item.name),
          description: `الكـــود : ${item.id}`
        }))
      }))
      return sendList(conn, m.chat, m, [L('المصــادر المتــاحة'), Q('اخــتر المــصدر لعــرض التفــاسير')], sections, '⌗╏اخــتر المــصدر')
    }

    // 2. الأقسام
    if (input === 'أقسام' || input === 'اقسام') {
      const sections = [{
        title: '⌗╏أقســام وعلــوم',
        rows: [
          { id: `${prefix}تفسير_علوم`, title: '⌗╏علــوم القــرآن والإعــراب', description: 'اخــتر مصــدر علــوم' },
          { id: `${prefix}تفسير_مصاحف`, title: '⌗╏المصــاحف والقــراءات', description: 'اخــتر مصحــفاً' },
          { id: `${prefix}تفسير_معاجم`, title: '⌗╏المعــاجم والتــحليل', description: 'اخــتر معجــماً' },
        ]
      }]
      return sendList(conn, m.chat, m, [L('أقســام وعلــوم القــرآن'), Q('اخــتر القــسم')], sections, '⌗╏اخــتر القــسم')
    }

    // 3. علوم / مصاحف / معاجم (قوائم)
    const listKinds = {
      'علوم': { section: 'uloom', pick: 'استعلام_علوم', title: 'علــوم القــرآن', hint: 'اخــتر المــصدر' },
      'مصاحف': { section: 'masahif', pick: 'اختيار_مصحف', title: 'المصــاحف', hint: 'اخــتر المــصحف' },
      'معاجم': { section: 'word-search', pick: 'اختيار_معجم', title: 'المعــاجم', hint: 'اخــتر المــعجم' },
    }
    if (listKinds[input]) {
      const k = listKinds[input]
      const links = await sectionLinks(k.section)
      const rows = links.slice(0, 20).map(link => ({
        id: `${prefix}تفسير_${k.pick} ${link.id}`,
        title: rowTitle(link.name),
        description: `الكــود : ${link.id}`
      }))
      return sendList(conn, m.chat, m, [L(k.title), Q(k.hint)], [{ title: `⌗╏${k.title}`, rows }], `⌗╏${k.hint}`)
    }

    // 4. اختيار مصدر → قائمة السور
    if (input.startsWith('اختيار_المصدر')) {
      const sourceId = input.split(/\s+/)[1]
      if (!sourceId) throw new Error('لم يتــم تحــديد المــصدر')
      const sources = await getSources()
      const suwar = getSuwarFromHome(await getHome())
      return sendList(conn, m.chat, m, [KV('المــصدر', sourceTitle(sourceId, sources)), Q('اخــتر الســورة')], suraSections(suwar, sourceId, prefix), '⌗╏اخــتر ســورة')
    }

    // 5. سورة → قائمة الآيات
    if (input.startsWith('سورة')) {
      const parts = input.split(/\s+/)
      const surahNum = Number(arToEn(parts[1]))
      const sourceId = parts[2] || 'ibn-katheer'
      const suwar = getSuwarFromHome(await getHome())
      if (!Number.isInteger(surahNum) || surahNum < 1 || surahNum > 114) throw new Error('رقــم الســورة غيــر صحــيح')
      const surah = suwar[surahNum - 1]
      const versesCount = surah[0]
      const sections = []
      for (let i = 1; i <= versesCount; i += 30) {
        const to = Math.min(i + 29, versesCount)
        const rows = []
        for (let j = i; j <= to; j++) rows.push({ id: `${prefix}تفسير_عرض_آية ${surahNum} ${j} ${sourceId}`, title: rowTitle(`آية ${j}`), description: `${surah[1]}` })
        sections.push({ title: `⌗╏${i} - ${to}`, rows })
      }
      return sendList(conn, m.chat, m, [KV('الســورة', surah[1]), KV('عــدد الآيــات', versesCount), Q('اخــتر الآيــة')], sections, '⌗╏اخــتر آيــة')
    }

    // 6. تفسير آية
    if (input.startsWith('عرض_آية') || input === 'آية' || input === 'اية') {
      const parts = input.split(/\s+/)
      const surahInput = parts[1]
      const ayah = Number(arToEn(parts[2]))
      if (!surahInput || !ayah) {
        const suwar = getSuwarFromHome(await getHome())
        return sendList(conn, m.chat, m, [L('اخــتر الســورة')], suraSections(suwar, 'ibn-katheer', prefix), '⌗╏اخــتر ســورة')
      }
      const sources = await getSources()
      const suwar = getSuwarFromHome(await getHome())
      const surah = findSurah(surahInput, suwar)
      if (ayah < 1 || ayah > surah.verses) throw new Error(`السورة تحتوي على ${surah.verses} آية فقط`)
      const source = resolveSource(parts.slice(3).join(' ') || 'ibn-katheer', sources)
      const r = await tafsirAyah(source, surah.number, ayah)
      if (await metaTafsir(conn, m, { sourceName: sourceTitle(source, sources), ref: `${surah.name} (${ayah})`, ayah: r.ayah, text: r.text, url: r.url, surah: surah.number, n: ayah, source, prefix })) return
      return m.reply(answer([KV('التفــسير', sourceTitle(source, sources)), KV('الســورة', `${surah.name} (${ayah})`)], `${r.ayah ? Q(r.ayah) + '\n\n' : ''}${r.text || 'لا توجــد مــادة'}`, r.url))
    }

    // 7. البحث
    if (input.startsWith('بحث')) {
      const query = input.split(/\s+/).slice(1).join(' ').trim()
      if (!query) return m.reply(box(L('اكــتب الكــلمة المــراد البــحث عنــها', '️'), KV('مثــال', `${prefix}تفسير بحــث رحمـــة`)))
      const raw = await getQuran()
      const suwar = getSuwarFromHome(await getHome())
      const results = []
      for (let i = 0; i < raw.length; i++) {
        const surah = locateAyah(i + 1, suwar)
        const verse = raw[i]?.[1] || raw[i]?.[0] || ''
        if (normalize(verse).includes(normalize(query))) results.push({ ...surah, text: verse })
        if (results.length >= 12) break
      }
      if (!results.length) return m.reply(box(L('مفيــش نتــايج', '️'), KV('البــحث', query)))
      const body = results.map((x, i) => `${KV(`${i + 1}`, `${x.name} - ${x.ayah}`)}\n${Q(x.text)}\n${BASE}/quran/${x.number}/${x.ayah}`).join('\n\n')
      if (await tryMeta(conn, m.chat, r => r
        .markdown(`** نتــائج البــحث: ${query}**`)
        .table([['#', 'الســورة', 'الآيــة'], ...results.map((x, i) => [String(i + 1), x.name, String(x.ayah)])])
        .sources(results.slice(0, 5).map(x => ({ name: `${x.name} - ${x.ayah}`, subtitle: x.text.slice(0, 60), url: `${BASE}/quran/${x.number}/${x.ayah}` })), 'tafsir.app')
        .suggestions(results.slice(0, 3).map(x => `${prefix}تفسير آيــة ${x.number} ${x.ayah}`)), { quoted: m })) return
      return m.reply([SEP, KV('نتــائج البــحث', query), '', body].join('\n') + `\n${FOOT}\n${SEP}`)
    }

    // 8. اختيارات علوم / مصحف / معجم
    if (input.startsWith('استعلام_علوم')) {
      const id = input.split(/\s+/)[1]
      return m.reply(box(KV('المــصدر', id), Q('للاستــعلام عن آيــة استــخدم'), `*${prefix}تفسير علـــوم ${id} 2 255*`))
    }
    if (input.startsWith('اختيار_مصحف')) {
      const id = input.split(/\s+/)[1]
      return m.reply(box(KV('المــصحف', id), Q('للاستــعلام عن آيــة استــخدم'), `*${prefix}تفسير مصحـــف ${id} 2 255*`))
    }
    if (input.startsWith('اختيار_معجم')) {
      const id = input.split(/\s+/)[1]
      return m.reply(box(KV('المــعجم', id), Q('للاستــعلام عن كلــمة استــخدم'), `*${prefix}تفسير معجـــم ${id} رحــم*`))
    }

    // 9. الأوامر النصية المباشرة
    const parts = input.split(/\s+/)
    const first = parts[0].toLowerCase()

    if (first === 'علوم') {
      const source = parts[1]
      const surah = Number(arToEn(parts[2]))
      const ayah = Number(arToEn(parts[3] || 1))
      if (!source || !Number.isInteger(surah) || !Number.isInteger(ayah)) return m.reply(box(L('صيــغة الأمــر غيــر صحيــحة', '️'), KV('مثــال', `${prefix}تفسير علـــوم siraaj-ghareeb 2 255`)))
      const r = await tafsirAyah(source, surah, ayah)
      if (await metaTafsir(conn, m, { sourceName: source, ref: `${surah} (${ayah})`, ayah: r.ayah, text: r.text, url: r.url, surah, n: ayah, source, prefix })) return
      return m.reply(answer([KV('علــوم القــرآن', source), KV('الســورة', `${surah} (${ayah})`)], `${r.ayah ? Q(r.ayah) + '\n\n' : ''}${r.text || 'لا توجــد مــادة'}`, r.url))
    }

    if (first === 'مصحف' || first === 'مصاحف') {
      const source = parts[1]
      const surah = Number(arToEn(parts[2]))
      const ayah = Number(arToEn(parts[3] || 1))
      if (!source || !Number.isInteger(surah) || !Number.isInteger(ayah)) return m.reply(box(L('صيــغة الأمــر غيــر صحيــحة', '️'), KV('مثــال', `${prefix}تفسير مصحـــف m-madinah-text 2 255`)))
      const r = await tafsirAyah(source, surah, ayah)
      return m.reply(answer([KV('المــصحف', source), KV('الســورة', `${surah} (${ayah})`)], r.ayah ? Q(r.ayah) : '', `${BASE}/${source}/${surah}/${ayah}`))
    }

    if (first === 'معجم' || first === 'معاجم') {
      const source = parts[1]
      const word = parts.slice(2).join(' ')
      if (!source || !word) return m.reply(box(L('صيــغة الأمــر غيــر صحيــحة', '️'), KV('مثــال', `${prefix}تفسير معجـــم lisan رحــم`)))
      const r = await dictionaryWord(source, word)
      return m.reply(answer([KV('المــعجم', source), KV('الكــلمة', word)], r.text || 'لا توجــد مــادة', r.url))
    }

    if (first === 'آية' || first === 'اية') {
      const surahInput = parts[1]
      const ayah = Number(arToEn(parts[2]))
      if (!surahInput || !Number.isInteger(ayah)) return m.reply(box(L('صيــغة الأمــر غيــر صحيــحة', '️'), KV('مثــال', `${prefix}تفسير آيــة 18 1 ابــن كثيـــر`)))
      const [suwar, sources] = await Promise.all([getHome().then(getSuwarFromHome), getSources()])
      const surah = findSurah(surahInput, suwar)
      if (ayah < 1 || ayah > surah.verses) throw new Error(`السورة تحتوي على ${surah.verses} آية فقط`)
      const source = resolveSource(parts.slice(3).join(' '), sources)
      const r = await tafsirAyah(source, surah.number, ayah)
      if (await metaTafsir(conn, m, { sourceName: sourceTitle(source, sources), ref: `${surah.name} (${ayah})`, ayah: r.ayah, text: r.text, url: r.url, surah: surah.number, n: ayah, source, prefix })) return
      return m.reply(answer([KV('التفــسير', sourceTitle(source, sources)), KV('الســورة', `${surah.name} (${ayah})`)], `${r.ayah ? Q(r.ayah) + '\n\n' : ''}${r.text || 'لا توجــد مــادة'}`, r.url))
    }

    // افتراضي: سورة ثم آية ثم مصدر
    const [suwar, sources] = await Promise.all([getHome().then(getSuwarFromHome), getSources()])
    const surah = findSurah(parts[0], suwar)
    const ayah = Number(arToEn(parts[1] || 1))
    const source = resolveSource(parts.slice(2).join(' '), sources)
    const r = await tafsirAyah(source, surah.number, ayah)
    if (await metaTafsir(conn, m, { sourceName: sourceTitle(source, sources), ref: `${surah.name} (${ayah})`, ayah: r.ayah, text: r.text, url: r.url, surah: surah.number, n: ayah, source, prefix })) return
      return m.reply(answer([KV('التفــسير', sourceTitle(source, sources)), KV('الســورة', `${surah.name} (${ayah})`)], r.text || 'لا توجــد مــادة', r.url))

  } catch (error) {
    console.error('[tafsir.app]', error)
    return m.reply(box(L('تعــذر جلــب النتــيجة', '️'), Q(error.message)))
  }
}

// أقسام قائمة السور (كل 20 سورة)
function suraSections(suwar, sourceId, prefix) {
  const sections = []
  for (let i = 0; i < 114; i += 20) {
    const rows = suwar.slice(i, i + 20).map((s, idx) => ({
      id: `${prefix}تفسير_سورة ${i + idx + 1} ${sourceId}`,
      title: rowTitle(s[1]),
      description: `${i + idx + 1} • ${s[0]}`
    }))
    sections.push({ title: `⌗╏${i + 1} - ${Math.min(i + 20, 114)}`, rows })
  }
  return sections
}

handler.command = /^(تفسير|tafsir|قران-تفسير|quran-tafsir|تفسير_.+)$/i
handler.help = ['تفسير']
handler.tags = ['islamic', 'quran']
export default handler
