import axios from 'axios'
import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys'
// ─── إعداد عميل mangatime.org ────────────────────────────────────────────────

const BASE    = 'https://mangatime.org'
const TRPC    = `${BASE}/api/trpc`
const HEADERS = {
  'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept':          'application/json',
  'Accept-Language': 'ar,en;q=0.9',
  'Referer':         BASE,
  'Origin':          BASE,
}

const http = axios.create({ headers: HEADERS, timeout: 30000 })
const LINE = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';
const FOOT = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*';

// جلسات المستخدمين
const sessions = new Map()

/** تشفير معاملات tRPC */
const trpcEncode = (obj) => encodeURIComponent(JSON.stringify({ json: obj }))

// ─── دوال الـ API ─────────────────────────────────────────────────────────────

/**
 * البحث عن مانجا
 * @param {string} query — اسم المانجا
 * @param {number} limit — عدد النتائج
 */
export async function searchManga(query, limit = 8) {
  const url = `${TRPC}/content.search?input=${trpcEncode({ query, page: 1, limit })}`
  const res  = await http.get(url)
  const data = res.data?.result?.data?.json
  return (data?.results || []).map(r => r.series).filter(Boolean)
}

/**
 * البحث الذكي: يجرب الاسم كما هو ثم يجرب بدون كلمات غير ضرورية
 * يعيد أول نتيجة لها فصول
 */
async function findSeries(query, manhwa = false) {
  const results = (await searchManga(query, manhwa ? 25 : 10)).filter((s) => !manhwa || s.type === 'manhwa').slice(0, 10)
  const withChapters = results.filter(s => (s.chapterCount || 0) > 0)
  return withChapters[0] || results[0] || null
}

/**
 * جلب تفاصيل مانجا بالـ slug والنوع
 */
export async function getSeriesDetails(slug, type) {
  const url = `${TRPC}/content.getSeriesBySlug?input=${trpcEncode({ slug, type })}`
  const res  = await http.get(url)
  return res.data?.result?.data?.json || null
}

/**
 * جلب قائمة فصول مانجا
 * @param {string} seriesId — المعرّف الداخلي
 * @param {number} limit    — عدد الفصول (-1 = الكل)
 */
async function getChapters(seriesId, limit = -1) {
  const url = `${TRPC}/content.getChapters?input=${trpcEncode({ seriesId, limit })}`
  const res  = await http.get(url)
  const chapters = res.data?.result?.data?.json?.chapters || []
  return chapters.sort((a, b) => a.number - b.number)
}

/**
 * جلب صور فصل معين
 * @param {string} chapterId — معرّف الفصل
 * @returns {string[]} — روابط الصور
 */
async function getChapterPages(chapterId) {
  const url = `${TRPC}/content.getChapterPages?input=${trpcEncode({ chapterId })}`
  const res  = await http.get(url)
  const data = res.data?.result?.data?.json
  if (!data) throw new Error('مفيش فــصل بــالاســم ده')
  if (data.isPremium && !data.isUnlocked) throw new Error('الفــصل ده مدفــوع')
  return { pages: data.pages || [], number: data.number, title: data.title }
}

// ─── دوال التحميل وإنشاء PDF ─────────────────────────────────────────────────

/**
 * تحميل صورة واحدة كـ Buffer
 */
async function downloadImage(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await http.get(url, {
        responseType: 'arraybuffer',
        headers: {
          ...HEADERS,
          'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'Sec-Fetch-Dest': 'image',
          'Sec-Fetch-Mode': 'no-cors',
          'Sec-Fetch-Site': 'same-origin',
        },
        timeout: 60000,
      })
      return Buffer.from(res.data)
    } catch (err) {
      if (i === retries - 1) throw err
      await new Promise(r => setTimeout(r, 1500 * (i + 1)))
    }
  }
}

/**
 * تحويل Buffer صورة إلى JPEG باستخدام sharp (يدعم webp/png/avif/gif)
 */
async function toJpeg(buf) {
  return sharp(buf).jpeg({ quality: 90 }).toBuffer()
}

/**
 * تحويل مجموعة صور إلى PDF واحد
 * @param {string[]} imageUrls — روابط الصور
 * @param {Function} [onProgress] — callback للتقدم
 */
async function imagesToPDF(imageUrls, onProgress) {
  const pdfDoc = await PDFDocument.create()

  for (let i = 0; i < imageUrls.length; i++) {
    if (onProgress) onProgress(i + 1, imageUrls.length)

    try {
      const rawBuf = await downloadImage(imageUrls[i])
      const urlLow = imageUrls[i].toLowerCase()

      let jpegBuf, meta
      if (urlLow.endsWith('.jpg') || urlLow.endsWith('.jpeg')) {
        jpegBuf = rawBuf
      } else {
        jpegBuf = await toJpeg(rawBuf)
      }

      meta = await sharp(jpegBuf).metadata()
      const pdfImg = await pdfDoc.embedJpg(jpegBuf)
      const page   = pdfDoc.addPage([meta.width, meta.height])
      page.drawImage(pdfImg, { x: 0, y: 0, width: meta.width, height: meta.height })
    } catch (err) {
      console.warn(`خطــأ في صفحــة ${i + 1}: جرب تاني بعد شوية`)
    }
  }

  if (pdfDoc.getPageCount() === 0) throw new Error('فشــل تحــميل كــل الصــور')
  return Buffer.from(await pdfDoc.save())
}

// ─── دوال القوائم التفاعلية ──────────────────────────────────────────────────

async function sendInteractive(conn, chatId, quoted, title, sections, buttonTitle, footer = 'MADE BY Johan') {
  const btn = {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({ title: buttonTitle || ' اختــار', sections })
  }
  
  const img = await prepareWAMessageMedia(
    { image: { url: KIMG(3) } },
    { upload: conn.waUploadToServer }
  )
  
  const msg = generateWAMessageFromContent(chatId, {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          header: { hasMediaAttachment: true, ...img },
          body: { text: title },
          footer: { text: footer },
          nativeFlowMessage: { buttons: [btn] }
        }
      }
    }
  }, { userJid: conn.user.jid, quoted })
  
  return conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })
}

// ─── مساعدات تنسيق الرسائل ────────────────────────────────────────────────────

const TYPE_AR = { manga: 'مانجا', manhwa: 'مانهوا', manhua: 'مانهوا صينية', webtoon: 'ويب تون' }
const STATUS_AR = { ongoing: ' مستمرة', completed: ' مكتملة', hiatus: '⏸ متوقفة', cancelled: ' ملغاة' }

function makeSearchButtons(results, query) {
  return {
    title: `${LINE}\n*⌗╏✮ نتــائج البــحث عــن : ${query}*\n\n*⌗╏عــدد النتــائج : ${results.length}*\n\n*⌗╏⭑݂ اختــار المــانجا مــن القائمــة*\n${FOOT}\n${LINE}`,
    sections: [{
      title: `نتــائج : ${query}`,
      rows: results.slice(0, 10).map((r, i) => ({
        header: ` ${i + 1}`,
        title: r.title.slice(0, 40),
        description: `${TYPE_AR[r.type] || r.type} | ${r.chapterCount || 0} فــصل`,
        id: `.manga_select ${i}`
      }))
    }],
    buttonTitle: ' اختــار المــانجا'
  }
}

function makeChapterButtons(chapters, seriesTitle) {
  const displayChapters = chapters.slice(-50).reverse()
  const sections = []
  
  for (let i = 0; i < displayChapters.length && sections.length < 5; i += 10) {
    const chunk = displayChapters.slice(i, i + 10)
    sections.push({
      title: `فصــل ${chunk[chunk.length - 1].number}–${chunk[0].number}`,
      rows: chunk.map((ch) => ({
        header: ` ${ch.number}`,
        title: ch.title ? `${ch.number} — ${ch.title.slice(0, 20)}` : `الفصـــل ${ch.number}`,
        description: ch.isPremium ? ' مدفــوع' : ' تحميل PDF',
        id: `.manga_download ${ch.number}`
      }))
    })
  }
  
  return {
    title: `${LINE}\n*⌗╏✮ ${seriesTitle}*\n\n*⌗╏عــدد الفــصول : ${chapters.length}*\n*⌗╏⭑݂ اختــار الفــصل اللي عايز تحمــله*\n${FOOT}\n${LINE}`,
    sections,
    buttonTitle: ' اختــار فــصل'
  }
}

// ─── المعالج الرئيسي ──────────────────────────────────────────────────────────

let handler = async function(m, { conn, args, usedPrefix, command }) {
  const chatId = m.chat
  const sid = `${chatId}:${m.sender}`
  const session = sessions.get(sid) || {}
  const manhwa = command === 'مانهوا' || command === 'manhwa'
  const text = (args || []).join(' ').trim()

  // ── اختيار مانجا من نتائج البحث ──────────────────────────────────────────
  if (command === 'manga_select') {
    const idx = parseInt(args[0])
    if (isNaN(idx) || !session.results) {
      await m.react('')
      return m.reply(`${LINE}\n*⌗╏ الجلســة انتهــت*\n*⌗╏⭑݂ اعمــل بحث تــاني*\n${FOOT}\n${LINE}`)
    }

    const series = session.results[idx]
    if (!series) {
      await m.react('')
      return m.reply(`${LINE}\n*⌗╏ اختيــار غــير صــالح*\n${FOOT}\n${LINE}`)
    }

    await m.react('')
    await m.reply(`${LINE}\n*⌗╏᭗ جــاري جلــب تفــاصيل ${series.title}...*\n${FOOT}\n${LINE}`)

    try {
      const details = await getSeriesDetails(series.slug, series.type)
      const seriesId = details?.id || series.id
      if (!seriesId) return m.reply(`${LINE}\n*⌗╏ تفــاصيل المــانجا مش مــوجودة*\n${FOOT}\n${LINE}`)

      const chapters = await getChapters(seriesId)
      if (!chapters.length) return m.reply(`${LINE}\n*⌗╏ مفيش فــصول متاحــة للمــانجا دي*\n${FOOT}\n${LINE}`)

      sessions.set(sid, {
        ...session,
        seriesTitle: series.title,
        chapters: chapters,
        seriesId: seriesId
      })

      // رسالة معلومات المانجا
      let msg = `${LINE}\n*⌗╏✮ ${series.title}*\n`
      msg += `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
      msg += `*⌗╏${TYPE_AR[series.type] || series.type} | ${STATUS_AR[series.status] || ''}*\n`
      if (details?.description) {
        msg += `\n ${details.description.slice(0, 300)}${details.description.length > 300 ? '...' : ''}\n`
      }
      msg += `\n*⌗╏إجمــالي الفــصول : ${chapters.length}*\n`

      await conn.sendMessage(chatId, { text: `${msg}\n${FOOT}\n${LINE}` }, { quoted: m })

      // قائمة الفصول
      const chData = makeChapterButtons(chapters, series.title)
      await sendInteractive(conn, chatId, m, chData.title, chData.sections, chData.buttonTitle)
      await m.react('')
    } catch (err) {
      await m.react('')
      m.reply(`${LINE}\n*⌗╏ خطــأ : جرب تاني بعد شوية*\n${FOOT}\n${LINE}`)
    }
    return
  }

  // ── تحميل فصل ──────────────────────────────────────────────────────────────
  if (command === 'manga_download') {
    const chapterNum = parseFloat(args[0])
    if (isNaN(chapterNum) || !session.chapters) {
      await m.react('')
      return m.reply(`${LINE}\n*⌗╏ الجلســة انتهــت*\n*⌗╏⭑݂ اعمــل بحث تــاني*\n${FOOT}\n${LINE}`)
    }

    const targetChapter = session.chapters.find(c => Math.abs(c.number - chapterNum) < 0.01)
    if (!targetChapter) {
      const available = session.chapters.map(c => c.number).slice(-15).join(', ')
      await m.react('')
      return m.reply(
        `${LINE}\n*⌗╏ الفصـــل ${chapterNum} مــش موجـــود*\n\n*⌗╏᭗ الفصـــول المتاحـــة (آخــر 15)*\n*⌗╏${available}*\n${FOOT}\n${LINE}`
      )
    }

    const seriesTitle = session.seriesTitle || 'المانجا'
    await m.react('')
    await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏جـــاري تحميـــل ${seriesTitle} — الفصـــل ${chapterNum}...*

⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

    try {
      const { pages, number } = await getChapterPages(targetChapter.id)
      if (!pages.length) {
        await m.react('')
        return m.reply(`${LINE}\n*⌗╏ مفيش صــور في الفــصل ده*\n${FOOT}\n${LINE}`)
      }

      await m.reply(`${LINE}\n*⌗╏᭗ ${pages.length} صــفحة — بيعمــل الـ PDF...*\n${FOOT}\n${LINE}`)

      const pdfBuf = await imagesToPDF(pages)

      const filename = `${seriesTitle.replace(/[^\w\s-]/g, '').trim()}_ch${number}.pdf`.replace(/\s+/g, '_')

      await conn.sendMessage(m.chat, {
        document: pdfBuf,
        fileName: filename,
        mimetype: 'application/pdf',
        caption:
          `${LINE}\n*⌗╏ ${seriesTitle}*\n\n*⌗╏الفصـــل : ${number}*\n*⌗╏الصفحـــات : ${pages.length}*\n${FOOT}\n${LINE}`,
      }, { quoted: m })

      await m.react('')
    } catch (err) {
      await m.react('')
      m.reply(`${LINE}\n*⌗╏ خطــأ : جرب تاني بعد شوية*\n${FOOT}\n${LINE}`)
    }
    return
  }

  // ── الأمر الرئيسي: البحث ──────────────────────────────────────────────────
  // إذا كان آخر كلمة رقم → تحميل مباشر
  const parts = text.split(/\s+/)
  const lastPart = parts[parts.length - 1]
  const chapterNum = parseFloat(lastPart)

  if (!isNaN(chapterNum) && parts.length > 1) {
    // تحميل مباشر: .مانجا one punch man 150
    const mangaQuery = parts.slice(0, parts.length - 1).join(' ').trim()
    
    await m.react('')
    await m.reply(`${LINE}\n*⌗╏᭗ جـــاري البحـــث عــن ${mangaQuery} — الفصـــل ${chapterNum}...*\n${FOOT}\n${LINE}`)

    try {
      const series = await findSeries(mangaQuery, manhwa)
      if (!series) {
        await m.react('')
        return m.reply(`${LINE}\n*⌗╏ مفيـــش مانــجا بالاســـم : ${mangaQuery}*\n${FOOT}\n${LINE}`)
      }

      const details = await getSeriesDetails(series.slug, series.type)
      const seriesId = details?.id || series.id
      if (!seriesId) return m.reply(`${LINE}\n*⌗╏ تفــاصيل المــانجا مش مــوجودة*\n${FOOT}\n${LINE}`)

      const chapters = await getChapters(seriesId)
      if (!chapters.length) return m.reply(`${LINE}\n*⌗╏ مفيش فــصول متاحــة للمــانجا دي*\n${FOOT}\n${LINE}`)

      const targetChapter = chapters.find(c => Math.abs(c.number - chapterNum) < 0.01)
      if (!targetChapter) {
        const available = chapters.map(c => c.number).slice(-15).join(', ')
        await m.react('')
        return m.reply(
          `${LINE}\n*⌗╏ الفصـــل ${chapterNum} مــش موجـــود فــي ${details?.title || series.title}*\n\n*⌗╏᭗ الفصـــول المتاحـــة (آخــر 15)*\n*⌗╏${available}*\n\n*⌗╏إجمالـــي الفصـــول : ${chapters.length}*\n${FOOT}\n${LINE}`
        )
      }

      const seriesTitle = details?.title || series.title
      await m.reply(`${LINE}\n*⌗╏ لقينـــا : ${seriesTitle} — الفصـــل ${chapterNum}*\n*⌗╏᭗ جـــاري تحميـــل الصـــور...*\n${FOOT}\n${LINE}`)

      const { pages, number } = await getChapterPages(targetChapter.id)
      if (!pages.length) {
        await m.react('')
        return m.reply(`${LINE}\n*⌗╏ مفيش صــور في الفــصل ده*\n${FOOT}\n${LINE}`)
      }

      await m.reply(`${LINE}\n*⌗╏᭗ ${pages.length} صــفحة — بيعمــل الـ PDF...*\n${FOOT}\n${LINE}`)

      const pdfBuf = await imagesToPDF(pages)

      const filename = `${seriesTitle.replace(/[^\w\s-]/g, '').trim()}_ch${number}.pdf`.replace(/\s+/g, '_')

      await conn.sendMessage(m.chat, {
        document: pdfBuf,
        fileName: filename,
        mimetype: 'application/pdf',
        caption:
          `${LINE}\n*⌗╏ ${seriesTitle}*\n\n*⌗╏الفصـــل : ${number}*\n*⌗╏الصفحـــات : ${pages.length}*\n${FOOT}\n${LINE}`,
      }, { quoted: m })

      await m.react('')
    } catch (err) {
      await m.react('')
      console.error('[manga] Error:', err)
      m.reply(`${LINE}\n*⌗╏ خطــأ : جرب تاني بعد شوية*\n${FOOT}\n${LINE}`)
    }
    return
  }

  // ── البحث العادي ──────────────────────────────────────────────────────────
  if (!text) {
    await m.react('')
    return m.reply(
      `${LINE}\n*⌗╏✮ تحميـــل مانــجا*\n\n*⌗╏᭗ طريقـــة الاستخـــدام*\n*⌗╏${usedPrefix}${command} <اســم المانجـــا>*\n*⌗╏${usedPrefix}${command} <اســم المانجـــا> <رقــم الفصـــل>*\n\n*⌗╏⭑݂ أمثلـــة*\n*⌗╏${usedPrefix}${command} solo leveling*\n*⌗╏${usedPrefix}${command} one punch man 150*\n\n*⌗╏اختـــار المانجـــا مــن القائمـــة بعــد البحـــث*\n${FOOT}\n${LINE}`
    )
  }

  // ── بحث ────────────────────────────────────────────────────────────────────
  const query = text
  await m.react('')
  await m.reply(`${LINE}\n*⌗╏᭗ جــاري البــحث عــن : ${query}...*\n${FOOT}\n${LINE}`)

  try {
    const results = (await searchManga(query, manhwa ? 25 : 10)).filter((s) => !manhwa || s.type === 'manhwa').slice(0, 10)
    if (!results.length) {
      await m.react('')
      return m.reply(`${LINE}\n*⌗╏ مفيش نتــائج للبــحث : ${query}*\n${FOOT}\n${LINE}`)
    }

    sessions.set(sid, { results })

    const searchData = makeSearchButtons(results, query)
    await sendInteractive(conn, chatId, m, searchData.title, searchData.sections, searchData.buttonTitle)
    await m.react('')
  } catch (err) {
    await m.react('')
    m.reply(`${LINE}\n*⌗╏ خطــأ : جرب تاني بعد شوية*\n${FOOT}\n${LINE}`)
  }
}

// ─── تكوين الهاندلر ──────────────────────────────────────────────────────────

handler.command = ['مانجا', 'manga', 'مانهوا', 'manhwa', 'manga_select', 'manga_download']
handler.tags = ['tools', 'downloader']
handler.help = ['مانجا <اســم>', 'مانجا <اســم> <رقــم الفــصل>']
handler.limit = 3

export default handler