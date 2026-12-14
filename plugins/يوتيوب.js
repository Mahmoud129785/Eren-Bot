import pkg from '@whiskeysockets/baileys'
const { generateWAMessageFromContent } = pkg
import yts from 'yt-search'
import { spawn } from 'child_process'
import { writeFileSync, unlinkSync, existsSync, readFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'
const CNV_BASE = 'https://cnv.cx'

const SESSIONS = new Map()
const TTL = 15 * 60 * 1000

const COMMANDS = {
  ytdl144:  { quality: '144',  format: 'mp4', vCodec: 'h264', isAudio: false, label: '144p' },
  ytdl240:  { quality: '240',  format: 'mp4', vCodec: 'h264', isAudio: false, label: '240p' },
  ytdl360:  { quality: '360',  format: 'mp4', vCodec: 'h264', isAudio: false, label: '360p' },
  ytdl480:  { quality: '480',  format: 'mp4', vCodec: 'h264', isAudio: false, label: '480p' },
  ytdl720:  { quality: '720',  format: 'mp4', vCodec: 'h264', isAudio: false, label: '720p' },
  ytdl1080: { quality: '1080', format: 'mp4', vCodec: 'h264', isAudio: false, label: '1080p' },
  ytdl2k:   { quality: '1440', format: 'mp4', vCodec: 'av1',  isAudio: false, label: '2K (1440p)' },
  ytdl4k:   { quality: '2160', format: 'mp4', vCodec: 'av1',  isAudio: false, label: '4K (2160p)' },
  ytmp3:    { quality: '720',  format: 'mp3', vCodec: 'h264', audioBitrate: '128', isAudio: true, label: 'MP3 128kbps' },
  ytmp3_256:{ quality: '720',  format: 'mp3', vCodec: 'h264', audioBitrate: '256', isAudio: true, label: 'MP3 256kbps' },
  ytmp3hd:  { quality: '720',  format: 'mp3', vCodec: 'h264', audioBitrate: '320', isAudio: true, label: 'MP3 320kbps' },
}

function setSession(jid, data) { SESSIONS.set(jid, { ...data, exp: Date.now() + TTL }) }
function getSession(jid) {
  const s = SESSIONS.get(jid)
  if (!s || Date.now() > s.exp) { SESSIONS.delete(jid); return null }
  return s
}

function withTimeout(promise, ms, msg) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), ms))
  ])
}

async function searchYouTube(query) {
  const res = await withTimeout(yts(query), 15000, 'انتهى وقت البحث')
  if (!res.videos || res.videos.length === 0) throw new Error('لم يتم العثور على نتائج')
  return res.videos.slice(0, 5).map(v => ({
    videoId: v.videoId,
    title: v.title.substring(0, 50),
    thumbnail: v.thumbnail,
    duration: v.timestamp,
    author: v.author.name
  }))
}

async function getKey(videoId) {
  const res = await withTimeout(
    fetch(`${CNV_BASE}/v2/sanity/key?id=${videoId}`, {
      headers: {
        'accept': '*/*',
        'origin': 'https://iframe.y2meta-uk.com',
        'referer': 'https://iframe.y2meta-uk.com/',
        'user-agent': UA,
      },
    }),
    15000,
    'انتهى وقت جلب المفتاح'
  )
  if (!res.ok) throw new Error(`فشل جلب المفتاح (${res.status})`)
  const data = await res.json()
  if (!data?.key) throw new Error('لم يتم استلام المفتاح')
  return data.key
}

async function convert(videoId, cfg, key) {
  const bodyParams = new URLSearchParams({
    link: `https://youtu.be/${videoId}`,
    format: cfg.format,
    videoQuality: cfg.quality,
    vCodec: cfg.vCodec,
    filenameStyle: 'pretty',
  })
  if (cfg.audioBitrate) bodyParams.append('audioBitrate', cfg.audioBitrate)

  const res = await withTimeout(
    fetch(`${CNV_BASE}/v2/converter`, {
      method: 'POST',
      headers: {
        'accept': '*/*',
        'content-type': 'application/x-www-form-urlencoded',
        'key': key,
        'origin': 'https://iframe.y2meta-uk.com',
        'referer': 'https://iframe.y2meta-uk.com/',
        'user-agent': UA,
      },
      body: bodyParams.toString(),
    }),
    30000,
    'انتهى وقت التحويل'
  )

  if (!res.ok) throw new Error(`فشل التحويل (${res.status})`)
  const data = await res.json()
  if (!data?.url) throw new Error(`لم يتم استخراج الرابط: ${JSON.stringify(data).slice(0, 200)}`)
  return data
}

async function downloadBuffer(url, retries = 10, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await withTimeout(
        fetch(url, {
          headers: {
            'referer': 'https://v6.www-y2mate.com/',
            'user-agent': UA,
          },
        }),
        60000,
        'timeout'
      )
      if (res.ok) {
        const ab = await res.arrayBuffer()
        const buf = Buffer.from(ab)
        if (buf.length > 1000) return buf
      }
    } catch {}
    await new Promise(r => setTimeout(r, delay))
  }
  return null
}

function processBuffer(inputBuf, isAudio) {
  return new Promise((resolve, reject) => {
    const ext = isAudio ? 'mp3' : 'mp4'
    const tmpIn = join(tmpdir(), `ytin_${Date.now()}_${Math.random().toString(36).slice(2)}.mp4`)
    const tmpOut = join(tmpdir(), `ytout_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`)
    writeFileSync(tmpIn, inputBuf)

    const args = isAudio
      ? ['-y', '-i', tmpIn, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', tmpOut]
      : ['-y', '-i', tmpIn, '-c:v', 'copy', '-c:a', 'aac', '-movflags', '+faststart', tmpOut]

    const ff = spawn('ffmpeg', args)
    let errLog = ''
    ff.stderr.on('data', d => { errLog += d.toString() })
    ff.on('close', code => {
      let result = null
      if (code === 0 && existsSync(tmpOut)) {
        try { result = readFileSync(tmpOut) } catch {}
      }
      try { unlinkSync(tmpIn) } catch {}
      try { unlinkSync(tmpOut) } catch {}
      if (result) resolve(result)
      else reject(new Error('ffmpeg: ' + errLog.slice(-300)))
    })
    ff.on('error', reject)
  })
}

async function sendList(conn, chatId, quoted, title, sections, btnTitle) {
  try {
    const btn = { name: 'single_select', buttonParamsJson: JSON.stringify({ title: btnTitle, sections }) }
    const msg = generateWAMessageFromContent(chatId, {
      viewOnceMessage: { message: { interactiveMessage: {
        body: { text: title }, footer: { text: '' },
        nativeFlowMessage: { buttons: [btn] },
      } } },
    }, { userJid: conn.user.jid, quoted })
    return __relay(conn, chatId, msg.message, { messageId: msg.key.id })
  } catch {
    let txt = title + '\n\n'
    sections.forEach(sec => {
      txt += `*${sec.title}*\n`
      sec.rows.forEach(r => { txt += `‏*˼🪽˹┆↜﹝${r.id} — ${r.title}﹞*\n` })
    })
    return __send(conn, chatId, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n${txt}\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*` }, { quoted })
  }
}

async function convertAndSend(m, conn, videoId, cfg) {
  await m.react('🪽')
  const statusMsg = await __send(conn, m.chat, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*
‏*˼🪽˹┆↜﹝جــاري تجهــيز ${cfg.label} ...﹞*
*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*` }, { quoted: m })

  try {
    const key = await getKey(videoId)
    await __send(conn, m.chat, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*
‏*˼🪽˹┆↜﹝تم جلــب المفــتاح، جــاري التحــويل...﹞*
*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*`, edit: statusMsg.key })

    const data = await convert(videoId, cfg, key)
    await __send(conn, m.chat, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*
‏*˼🪽˹┆↜﹝جــاري التحــميل...﹞*
*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*`, edit: statusMsg.key })

    await new Promise(r => setTimeout(r, 2000))
    const rawBuf = await downloadBuffer(data.url)
    if (!rawBuf) throw new Error('فشل تحميل الملف')

    let finalBuf
    try {
      finalBuf = await processBuffer(rawBuf, cfg.isAudio)
    } catch {
      finalBuf = rawBuf
    }

    if (cfg.isAudio) {
      await __send(conn, m.chat, {
        audio: finalBuf,
        mimetype: 'audio/mpeg',
        ptt: false,
      }, { quoted: m })
    } else {
      await __send(conn, m.chat, {
        video: finalBuf,
        mimetype: 'video/mp4',
        caption: `*˼🪽˹┆↜﹝${cfg.label}﹞*`,
      }, { quoted: m })
    }
    await m.react('')
  } catch (err) {
    await m.react('')
    await __send(conn, m.chat, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*
‏*˼🪽˹┆فشــل ↜﹝${err.message}﹞*
*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*` }, { quoted: m })
  }
}

// Eren decoration, local to this plugin: every send goes through these, no shared conn patch
const __CREDIT = '*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*'
function __tail(s) {
  let out = String(s == null ? '' : s)
  if (out.indexOf('MADE BY Johan') === -1) out += '\n' + __CREDIT
  return out
}
function __send(conn, jid, payload, opts) {
  try {
    if (payload && typeof payload.text === 'string') payload.text = __tail(payload.text)
    if (payload && typeof payload.caption === 'string') payload.caption = __tail(payload.caption)
  } catch (e) {}
  return conn.sendMessage(jid, payload, opts)
}
function __relay(conn, jid, message, opts) {
  try {
    const im = message && message.viewOnceMessage && message.viewOnceMessage.message && message.viewOnceMessage.message.interactiveMessage
    if (im) {
      const ft = (im.footer && typeof im.footer.text === 'string') ? im.footer.text : ''
      im.footer = { text: __tail(ft).replace(/^\n+/, '') }
    }
    if (message && typeof message.conversation === 'string') message.conversation = __tail(message.conversation)
    const ext = message && message.extendedTextMessage
    if (ext && typeof ext.text === 'string') ext.text = __tail(ext.text)
  } catch (e) {}
  return conn.relayMessage(jid, message, opts)
}
function __reply(m, text, ...rest) {
  try {
    if (typeof text === 'string') text = __tail(text)
    else if (text && typeof text === 'object' && typeof text.text === 'string') text = { ...text, text: __tail(text.text) }
  } catch (e) {}
  return m.reply(text, ...rest)
}
let handler = async (m, { conn, text, usedPrefix, command }) => {

  if (command === 'يوتيوب' || command === 'youtube') {
    if (!text) {
      return __reply(m, `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n‏*˼🪽˹┆↜﹝أوامــر تحمــيل يوتــيوب﹞*\n\n‏*˼🪽˹┆↜﹝${usedPrefix}يوتيوب <اســم أو رابــط> — يفــتح قائــمة الجــودات﹞*\n\n‏*˼🪽˹┆↜﹝أو استــخدم مباشــرة﹞*\n*˹🪽˼┆↝﹝${usedPrefix}ytdl720 / ${usedPrefix}ytmp3 / ${usedPrefix}ytmp3_256 / ${usedPrefix}ytmp3hd﹞*\n\n‏*˼🪽˹┆مثــال ↜﹝${usedPrefix}يوتيوب moon light xxtentacion﹞*\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*`)
    }

    await m.react('🪽')

    try {
      if (/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/.test(text)) {
        const match = text.match(/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/)
        const videoId = match[1]
        const videoTitle = 'YouTube Video'
        const thumbnail = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

        setSession(m.sender, { videoId, title: videoTitle })
        await m.react('')

        const sections = [
          {
            title: ' فيديو',
            rows: [
              { id: `${usedPrefix}ytdl144`, title: ' 144p' },
              { id: `${usedPrefix}ytdl240`, title: ' 240p' },
              { id: `${usedPrefix}ytdl360`, title: ' 360p' },
              { id: `${usedPrefix}ytdl480`, title: ' 480p' },
              { id: `${usedPrefix}ytdl720`, title: ' 720p' },
              { id: `${usedPrefix}ytdl1080`, title: ' 1080p' },
              { id: `${usedPrefix}ytdl2k`, title: ' 2K (1440p)' },
              { id: `${usedPrefix}ytdl4k`, title: ' 4K (2160p)' },
            ],
          },
          {
            title: ' صوت',
            rows: [
              { id: `${usedPrefix}ytmp3`, title: ' MP3 128kbps' },
              { id: `${usedPrefix}ytmp3_256`, title: ' MP3 256kbps' },
              { id: `${usedPrefix}ytmp3hd`, title: ' MP3 320kbps' },
            ],
          },
        ]

        let caption = ` *${videoTitle}*\n\n‏*˼🪽˹┆↜﹝اخــتر الجــودة المطــلوبة﹞*`
        if (thumbnail) {
          try {
            await __send(conn, m.chat, { image: { url: thumbnail }, caption }, { quoted: m })
          } catch {
            await __send(conn, m.chat, { text: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n${caption}\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*` }, { quoted: m })
          }
        }

        return sendList(conn, m.chat, m, caption, sections, 'خيارات التحميل')
      }

      // البحث
      const results = await searchYouTube(text.trim())
      await m.react('')

      // عرض النتائج كأزرار
      const rows = results.map((v, i) => ({
        id: `${usedPrefix}yt_select ${v.videoId}`,
        title: `${i + 1}. ${v.title}`,
        description: `${v.author} • ${v.duration}`
      }))

      // إرسال أول نتيجة مع صورة
      const first = results[0]
      if (first.thumbnail) {
        try {
          await __send(conn, m.chat, {
            image: { url: first.thumbnail },
            caption: `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n‏*˼🪽˹┆↜﹝نتــائج البــحث﹞*\n‏*˼🪽˹┆↜﹝اخــتر فيــديو من القــائمة﹞*\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*`
          }, { quoted: m })
        } catch {}
      }

      return sendList(conn, m.chat, m, ` *نتائج البحث عن:* ${text}\n\nاختر فيديو:`, [
        { title: ' النتائج', rows }
      ], 'اختر فيديو')

    } catch (e) {
      await m.react('')
      return __reply(m, ` ${e.message}`)
    }
  }

  if (command === 'yt_select') {
    const videoId = text.trim()
    if (!videoId) return __reply(m, '*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n‏*˼🪽˹┆↜﹝خطــأ في الاخــتيار﹞*\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*')

    setSession(m.sender, { videoId })
    await m.react('')

    const sections = [
      {
        title: ' فيديو',
        rows: [
          { id: `${usedPrefix}ytdl144`, title: ' 144p' },
          { id: `${usedPrefix}ytdl240`, title: ' 240p' },
          { id: `${usedPrefix}ytdl360`, title: ' 360p' },
          { id: `${usedPrefix}ytdl480`, title: ' 480p' },
          { id: `${usedPrefix}ytdl720`, title: ' 720p' },
          { id: `${usedPrefix}ytdl1080`, title: ' 1080p' },
          { id: `${usedPrefix}ytdl2k`, title: ' 2K (1440p)' },
          { id: `${usedPrefix}ytdl4k`, title: ' 4K (2160p)' },
        ],
      },
      {
        title: ' صوت',
        rows: [
          { id: `${usedPrefix}ytmp3`, title: ' MP3 128kbps' },
          { id: `${usedPrefix}ytmp3_256`, title: ' MP3 256kbps' },
          { id: `${usedPrefix}ytmp3hd`, title: ' MP3 320kbps' },
        ],
      },
    ]

    return sendList(conn, m.chat, m, ' اختر الجودة المطلوبة:', sections, 'خيارات التحميل')
  }

  const cfg = COMMANDS[command]
  if (!cfg) return

  let videoId = null
  if (text && /(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/.test(text)) {
    videoId = text.match(/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/)[1]
  } else {
    const sess = getSession(m.sender)
    if (!sess?.videoId) {
      if (!text) return __reply(m, `*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*\n‏*˼🪽˹┆↜﹝اكــتب اســم أو رابــط﹞*\n‏*˼🪽˹┆↜﹝${usedPrefix}${command} <اســم أو رابــط>﹞*\n*⎔ • ╃┉═ ⌯ ━ ⊱🪽⊰ ━ ⌯ ═┉╄ • ⎔*`)
      try {
        const results = await searchYouTube(text.trim())
        videoId = results[0].videoId
      } catch (e) {
        await m.react('')
        return __reply(m, ` ${e.message}`)
      }
    } else {
      videoId = sess.videoId
    }
  }

  await convertAndSend(m, conn, videoId, cfg)
}

handler.help = ['يوتيوب <اسم أو رابط>', ...Object.keys(COMMANDS).map(c => `‏*˼🪽˹┆↜﹝${c} <اســم أو رابــط>﹞*`)]
handler.tags = ['downloader']
handler.command = ['يوتيوب', 'youtube', 'yt_select', ...Object.keys(COMMANDS)]
handler.limit = 2

export default handler
