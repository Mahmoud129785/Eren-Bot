import { deco } from '../core/deco.js'
import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys'
const SITE = 'https://www.salatcalendar.com'
const GEO = 'https://nominatim.openstreetmap.org/search'
const TZ = 'https://timeapi.io/api/TimeZone/coordinate'
const cache = new Map()

// ───────────── الزخرفة ─────────────
const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const L = (t, e = '') => `\u200f*⌗╏${t}*`
const KV = (k, v, e = '') => `\u200f*⌗╏${k} : ${v}*`
const Q = t => `> *⌗╏${t}*`
const FOOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const box = (...lines) => [SEP, ...lines, FOOT, SEP].join('\n')
const rowTitle = t => `⌗╏${String(t).slice(0, 20)}`

async function request(url, options = {}, retries = 2) {
  let last
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      last = error
      if (i < retries) await new Promise(resolve => setTimeout(resolve, 700 * (i + 1)))
    }
  }
  throw last
}

;

function normalize(value = '') {
  return String(value).toLowerCase().replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـٰ]/g, '').trim()
}

function localDate(timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date())
  const get = type => parts.find(x => x.type === type)?.value
  return `${get('day')}/${get('month')}/${get('year')}`
}

;

async function findCity(query) {
  const url = `${SITE}/index.php/favorite/get_city?term=${encodeURIComponent(query)}`
  const response = await request(url, { headers: { Accept: 'application/json' } })
  const items = await response.json()
  if (!Array.isArray(items) || !items.length) return { id: '0', label: query }

  const requestedParts = query.split(/\s+/).slice(1)
  const byRequestedCountry = items.find(item => requestedParts.some(part => normalize(item.label).includes(normalize(part))))
  const selected = requestedParts.length && byRequestedCountry ? byRequestedCountry : { id: '0', label: query }
  return { ...selected, label: String(selected.label).replace(/\s+/g, ' ').trim() }
}

async function coordinates(label, query) {
  const countryAliases = { uk: 'بريطانيا', england: 'بريطانيا', usa: 'United States', us: 'United States', uae: 'United Arab Emirates' }
  const queryParts = query.split(/\s+/)
  const country = countryAliases[queryParts.at(-1)?.toLowerCase()]
  const geocodeQuery = country ? `${queryParts.slice(0, -1).join(' ')}, ${country}` : query
  const response = await request(`${GEO}?q=${encodeURIComponent(geocodeQuery)}&format=jsonv2&limit=1`, {
    headers: { 'User-Agent': 'salatcalendar-whatsapp-plugin/1.0' },
  })
  let items = await response.json()
  if (!items.length && query) {
    const retry = await request(`${GEO}?q=${encodeURIComponent(query)}&format=jsonv2&limit=1`, {
      headers: { 'User-Agent': 'salatcalendar-whatsapp-plugin/1.0' },
    })
    items = await retry.json()
  }
  if (!items.length) throw new Error(`تعذر تحديد إحداثيات المدينة: ${label}`)
  return { lat: Number(items[0].lat), lon: Number(items[0].lon), display: items[0].display_name }
}

async function timezone(lat, lon) {
  const response = await request(`${TZ}?latitude=${lat}&longitude=${lon}`, { headers: { Accept: 'application/json' } })
  const data = await response.json()
  return data.timeZone || 'UTC'
}

async function getPrayerData(location, date) {
  const [day, month, year] = date.split('/')
  const url = `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${location.lat}&longitude=${location.lon}&method=5`
  const response = await request(url, { headers: { Accept: 'application/json' } })
  const data = await response.json()
  if (data.code !== 200 || !data.data?.timings) throw new Error('لم يرجع مصدر المواقيت جدولاً صالحاً')
  return data.data
}

function formatPrayerData(city, date, data) {
  const timings = data.timings
  const rows = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']]
    .filter(([key]) => timings[key])
    .map(([key, label]) => `️ ${label}: ${timings[key]}`)
  if (!rows.length) throw new Error('لم يتم العثور على أوقات الصلوات')
  return box(
    KV('المـدينة', city.label),
    KV('التـاريخ', date),
    '',
    ...rows,
    '',
    ` ${SITE}/`
  )
}

async function sendList(conn, chatId, quoted, title, sections, btnTitle) {
  try {
    const btn = {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title: btnTitle, sections })
    }
    const img = await prepareWAMessageMedia(
      { image: { url: KIMG(6) } },
      { upload: conn.waUploadToServer }
    )
    const msg = generateWAMessageFromContent(chatId, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            header: { hasMediaAttachment: true, ...img },
            body: { text: title },
            footer: { text: '⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷' },
            nativeFlowMessage: { buttons: [btn] }
          }
        }
      }
    }, { userJid: conn.user.jid, quoted })
    return conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })
  } catch (e) {
    console.error('SendList Error:', e.message)
    let text = title + '\n\n'
    sections.forEach(sec => {
      text += `*${sec.title}*\n`
      sec.rows.forEach(r => { text += `  • ${r.title}\n` })
    })
    return conn.sendMessage(chatId, { text }, { quoted })
  }
}

const handler = async (m, { conn, args = [], text = '', usedPrefix = '.', command = '' }) => {
  const prefix = usedPrefix || '.'
  let input = (String(text || '').trim() || args.join(' ')).trim()

  // إذا تم استدعاء الأمر بدون مدينة (أو تم اختيار مدينة من الأزرار)
  if (!input || command.includes('_city')) {
    if (input && command.includes('_city')) {
      const selectedCity = input;
      try {
        const city = await findCity(selectedCity)
        const point = await coordinates(city.label, selectedCity)
        city.lat = point.lat
        city.lon = point.lon
        city.timeZone = await timezone(point.lat, point.lon)
        const date = localDate(city.timeZone)
        const data = await getPrayerData(city, date)
        return m.reply(formatPrayerData(city, date, data))
      } catch (error) {
        console.error('[salatcalendar]', error)
        return m.reply(box(L('تعذر جلب المواقـيت', '️'), Q(error.message)))
      }
    }

    const sections = [{
      title: '⌗╏مـدن شائـعة',
      rows: [
        { id: `${prefix}اذان_مدينة القاهرة`, title: rowTitle('القاهرة، مصر'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة مكة السعودية`, title: rowTitle('مكة، السعودية'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة المدينة المنورة السعودية`, title: rowTitle('المدينة، السعودية'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة الرياض السعودية`, title: rowTitle('الرياض، السعودية'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة دبي الامارات`, title: rowTitle('دبي، الإمارات'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة لندن UK`, title: rowTitle('لندن، بريطانيا'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة نيويورك USA`, title: rowTitle('نيويورك، أمريكا'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة اسطنبول تركيا`, title: rowTitle('اسطنبول، تركيا'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة جاكرتا اندونيسيا`, title: rowTitle('جاكرتا، إندونيسيا'), description: 'مواقـيـت الصـلاة' },
        { id: `${prefix}اذان_مدينة كوالالمبور ماليزيا`, title: rowTitle('كوالالمبور، ماليزيا'), description: 'مواقـيـت الصـلاة' },
      ]
    }]
    return sendList(conn, m.chat, m, box(L('اختر المـدينة لعرض مواقـيـت الصـلاة', ''), Q('أو اكتب اسم المـدينة مباشرة')), sections, '⌗╏اختر مـدينة')
  }

  try {
    const query = input.replace(/^(اذان|أذان|صلاة|مواقيت|salat|prayer)\s*/i, '').trim()
    if (!query) return m.reply(deco(`اكتـــب اســم المدينـــة\nمثـــال: ${prefix}اذان القاهـــرة`))
    const city = await findCity(query)
    const point = await coordinates(city.label, query)
    city.lat = point.lat
    city.lon = point.lon
    city.timeZone = await timezone(point.lat, point.lon)
    const date = localDate(city.timeZone)
    const data = await getPrayerData(city, date)
    return m.reply(formatPrayerData(city, date, data))
  } catch (error) {
    console.error('[salatcalendar]', error)
    return m.reply(box(L('تعذر جلب مواقـيـت الصـلاة', '️'), Q(error.message)))
  }
}

handler.command = /^(اذان|أذان|صلاة|مواقيت|salat|prayer|اذان_مدينة)$/i
handler.help = ['اذان القاهرة', 'اذان مكة السعودية']
handler.tags = ['islamic', 'tools']
export default handler