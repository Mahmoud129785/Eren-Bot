/**
 * حزمة-متحركة — باكدج ملصقات متحركة من فيديوهات بينتريست (10 ثانية أو أقل)
 * Code By Johan Dev
 */
import 'axios';
import crypto from 'crypto'
import https from 'https'
import JSZip from 'jszip'
import { spawn } from 'child_process'
import { writeFileSync, readFileSync, unlinkSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { pinterest } from '../core/pinterest.js'
const NL = String.fromCharCode(10)
const LINE = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';
const FOOT = '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*';
const DEFAULT_THUMB = "https://i.postimg.cc/w1Ln04gV/upload-1775306108949.jpg"
const UA_MOB = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36'

const MP4_QUALITIES = ['720w', '480w', '360w', '240w']
;

const sessions = new Map()

;

function extractVideoInfo(pin) {
  // Pinterest قد يعيد الفيديو في صيغ مختلفة حسب نوع الـ Pin.
  const directLists = [
    pin?.videos?.video_list,
    pin?.video?.video_list,
    pin?.pin?.videos?.video_list,
    pin?.pin?.video?.video_list,
  ].filter(Boolean)

  for (const videoList of directLists) {
    const formats = Object.values(videoList).filter(v => v?.url)
    if (formats.length) {
      const best = formats.sort((a, b) =>
        ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0))
      )[0]
      return {
        video_signature: pin?.videos?.video_signature || pin?.video?.video_signature || null,
        video_url: best.url,
        hls_url: formats.find(v => /\.m3u8/i.test(v.url))?.url || null,
        duration: best.duration,
        width: best.width,
        height: best.height,
        all_formats: videoList,
      }
    }
  }

  const storyData = pin?.story_pin_data
  if (!storyData) return null
  const pages = storyData?.pages_preview || storyData?.pages
  if (!Array.isArray(pages) || !pages.length) return null
  
  for (const page of pages) {
    const blocks = page?.blocks
    if (!Array.isArray(blocks)) continue
    for (const block of blocks) {
      if (block.type === 'story_pin_video_block' || block.block_type === 3) {
        const videoList = block.video?.video_list
        if (videoList) {
          const bestVideo = Object.values(videoList).filter(v => v?.url).sort((a, b) =>
            ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0))
          )[0]
          if (!bestVideo) continue
          return {
            video_signature: block.video_signature,
            video_url: bestVideo?.url,
            hls_url: videoList?.V_HLSV3_MOBILE?.url || videoList?.V_HLSV4_HLS?.url,
            duration: bestVideo?.duration,
            width: bestVideo?.width,
            height: bestVideo?.height,
            all_formats: videoList
          }
        }
      }
    }
  }
  return null
}

async function searchPinterest(query, maxResults = 5) {
  // المصدر الوحيد لبينتريست: core/pinterest.js — بيرجّع ريلز جاهزة بنفس الشكل القديم
  const r = await pinterest.searchVideos(query, { page_size: maxResults })
  const out = []
  for (const p of (r.results || [])) {
    if (out.length >= maxResults) break
    const v = p.video
    if (!v || !v.url) continue
    out.push({
      id: p.id,
      title: p.title || (p.description || '').slice(0, 50) || 'بــدون عنــوان',
      description: p.description || null,
      best_cover: p.image || DEFAULT_THUMB,
      video_signature: null,
      video_url: v.url,
      hls_url: /\.m3u8/i.test(v.url) ? v.url : null,
      video_duration: v.duration || null,
      video_width: v.width || null,
      video_height: v.height || null,
      all_formats: [{ url: v.url, width: v.width, height: v.height }],
      pin_url: p.url || ('https://www.pinterest.com/pin/' + p.id + '/'),
    })
  }
  return out
}

function buildMp4Urls(videoSig) {
  const path = videoSig.slice(0, 2) + '/' + videoSig.slice(2, 4) + '/' + videoSig.slice(4, 6) + '/' + videoSig
  const urls = {}
  for (const q of MP4_QUALITIES) urls[q] = `https://v1.pinimg.com/videos/iht/expMp4/${path}_${q}.mp4`
  return urls
}

const bannedWords = [
  // مصطلحات عامة
  'nsfw', 'hentai', 'ecchi', 'naked', 'sex', 'porn', '+18', '18+', 'عاري', 'جنس', 'سكس', 'مؤخرة', 'ثدي',
  'ass', 'pussy', 'boobs', 'rule34', 'undress', 'erotic', 'بورن', 'اباحي', 'إباحي', 'نيك', 'قذف', 'شذوذ', 'لواط',
  // أشهر الأسماء غير الأخلاقية والممثلات في هذا المجال
  'mia khalifa', 'Mia Khalifa', 'مايا خليفة', 'مايا خليفه', 
  'lana rhoades', 'لانا رودز', 
  'riley reid', 'رايلي ريد', 
  'angela white', 'أنجيلا وايت', 
  'eva elfie', 'إيفا إلفي', 
  'lisa ann', 'ليسا آن',
  'Mia Malkova', 'ميا مالكوفا',
  'dani daniels', 'داني دانيلز',
  'leah gotti', 'ليه غوتي',
  'sunny leone', 'ساني ليون'
];

function sha256(buffer) {
    return crypto.createHash('sha256').update(buffer).digest();
}

function toB64Url(buffer) {
    return Buffer.from(buffer)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

async function makeTrayWebp(buffer) {
    const sharpMod = await import('sharp').catch(() => null);
    if (!sharpMod?.default) throw new Error('ركّــب مكتبـــة sharp الـــأول مــن:\nᥒρm 𝗂 ᥉һᥲꭇρ');

    return await sharpMod.default(buffer, { animated: false })
        .resize(252, 252, { fit: 'cover' })
        .webp()
        .toBuffer();
}

;

async function makeThumbnailJpeg(buffer) {
    const sharpMod = await import('sharp').catch(() => null);
    if (!sharpMod?.default) throw new Error('ركّــب مكتبـــة sharp الـــأول مــن:\nᥒρm 𝗂 ᥉һᥲꭇρ');

    return await sharpMod.default(buffer)
        .resize(252, 252, { fit: 'cover' })
        .jpeg()
        .toBuffer();
}

async function uploadToServer(conn, buffer, { hkdf, mediaPath, mediaKey = crypto.randomBytes(32) }) {
    const expanded = Buffer.from(
        crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from(hkdf), 112),
    );

    const iv = expanded.subarray(0, 16);
    const cipherKey = expanded.subarray(16, 48);
    const macKey = expanded.subarray(48, 80);

    const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);

    const mac = crypto
        .createHmac('sha256', macKey)
        .update(iv)
        .update(encrypted)
        .digest()
        .subarray(0, 10);

    const encBuffer = Buffer.concat([encrypted, mac]);
    const fileEncSha256 = sha256(encBuffer);

    const iq = await conn.query({
        tag: 'iq',
        attrs: {
            id: conn.generateMessageTag?.() ?? Date.now().toString(),
            to: 's.whatsapp.net',
            type: 'set',
            xmlns: 'w:m',
        },
        content: [{ tag: 'media_conn', attrs: {} }],
    });

    const mediaConn = iq.content?.find(v => v.tag === 'media_conn');
    if (!mediaConn) throw new Error('media_conn مــش موجـــود');

    const auth = mediaConn.attrs?.auth;
    const hosts = (mediaConn.content || [])
        .filter(v => v.tag === 'host')
        .map(v => v.attrs?.hostname)
        .filter(Boolean);

    if (!hosts.length) throw new Error('هوســت الرفــع مش موجــود');

    const token = encodeURIComponent(
        fileEncSha256.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''),
    );

    for (const host of hosts) {
        try {
            const json = await new Promise((resolve, reject) => {
                const url = new URL(`https://${host}${mediaPath}/${token}?auth=${encodeURIComponent(auth)}&token=${token}`);
                const req = https.request({
                    hostname: url.hostname,
                    port: 443,
                    path: url.pathname + url.search,
                    method: 'POST',
                    headers: {
                        Origin: 'https://web.whatsapp.com',
                        Referer: 'https://web.whatsapp.com/',
                        'Content-Type': 'application/octet-stream',
                        'Content-Length': encBuffer.length,
                    },
                }, (res) => {
                    let body = '';
                    res.on('data', c => body += c);
                    res.on('end', () => {
                        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error('Upload failed'));
                        resolve(JSON.parse(body));
                    });
                });
                req.on('error', reject);
                req.write(encBuffer);
                req.end();
            });

            const directPath = json.direct_path ?? json.directPath ?? json.url ?? json.path;
            if (directPath) return { mediaKey, fileLength: buffer.length, fileSha256: sha256(buffer), fileEncSha256, directPath, ...json };
        } catch {}
    }
    throw new Error('كل محاولات الرفــع على السيرفــر فشــلت');
}

/* ========= فيديو -> ملصق متحرك WebP ========= */
const MAX_STICKER_BYTES = 500 * 1024
const MAX_SECONDS = 10

function run(cmd, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args)
    let err = ''
    const timer = setTimeout(() => { try { p.kill('SIGKILL') } catch (e) {} }, timeoutMs || 120000)
    p.stderr.on('data', d => { err += d.toString() })
    p.on('error', e => { clearTimeout(timer); reject(e) })
    p.on('close', code => { clearTimeout(timer); resolve({ code, err }) })
  })
}

async function hlsToMp4Buffer(hlsUrl) {
  const out = join(tmpdir(), 'hzm_' + Date.now() + '.mp4')
  const r = await run('ffmpeg', ['-y', '-i', hlsUrl, '-c', 'copy', '-c:a', 'aac', '-movflags', '+faststart', out], 120000)
  if (r.code !== 0 || !existsSync(out)) throw new Error('ffmpeg HLS: ' + r.err.slice(-200))
  const buf = readFileSync(out)
  try { unlinkSync(out) } catch (e) {}
  return buf
}

async function videoBuffer(pin) {
  const hdrs = { 'user-agent': UA_MOB, referer: 'https://www.pinterest.com/' }
  if (pin.video_signature) {
    const urls = buildMp4Urls(pin.video_signature)
    for (const q of MP4_QUALITIES) {
      try {
        const res = await fetch(urls[q], { headers: hdrs, signal: AbortSignal.timeout(20000) })
        if (res.ok) {
          const b = Buffer.from(await res.arrayBuffer())
          if (b.length > 5000) return b
        }
      } catch (e) {}
    }
  }
  if (pin.video_url && !/\.m3u8/i.test(pin.video_url)) {
    try {
      const res = await fetch(pin.video_url, { headers: hdrs, signal: AbortSignal.timeout(20000) })
      if (res.ok) {
        const b = Buffer.from(await res.arrayBuffer())
        if (b.length > 5000) return b
      }
    } catch (e) {}
  }
  const hls = pin.hls_url || (pin.video_url && /\.m3u8/i.test(pin.video_url) ? pin.video_url : null)
  if (hls) return await hlsToMp4Buffer(hls)
  throw new Error('مفيش مصدر فيديو')
}

async function videoToAnimatedWebp(buffer) {
  const inPath = join(tmpdir(), 'hzi_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex') + '.mp4')
  writeFileSync(inPath, buffer)
  const attempts = [
    { fps: 12, size: 512, q: 40, comp: 4 },
    { fps: 10, size: 512, q: 30, comp: 6 },
    { fps: 8, size: 400, q: 30, comp: 6 },
    { fps: 6, size: 320, q: 25, comp: 6 }
  ]
  let chosen = null
  try {
    for (let i = 0; i < attempts.length; i++) {
      const a = attempts[i]
      const outPath = join(tmpdir(), 'hzo_' + Date.now() + '_' + i + '.webp')
      const vf = 'fps=' + a.fps + ',scale=' + a.size + ':' + a.size + ':force_original_aspect_ratio=decrease:flags=lanczos,pad=' + a.size + ':' + a.size + ':(ow-iw)/2:(oh-ih)/2:color=0x00000000'
      await run('ffmpeg', ['-y', '-i', inPath, '-vf', vf, '-c:v', 'libwebp', '-lossless', '0', '-compression_level', String(a.comp), '-q:v', String(a.q), '-loop', '0', '-an', '-t', String(MAX_SECONDS), outPath], 150000)
      if (existsSync(outPath)) {
        const buf = readFileSync(outPath)
        try { unlinkSync(outPath) } catch (e) {}
        chosen = buf
        if (buf.length <= MAX_STICKER_BYTES) break
      }
    }
    if (!chosen || !chosen.length) throw new Error('فشل تحويل الفيديو لملصق')
    return chosen
  } finally {
    try { if (existsSync(inPath)) unlinkSync(inPath) } catch (e) {}
  }
}

/* ========= استيكر بصوت (نفس فكرة صوت-استيكر) ========= */
let _protoPatched = false
function patchProto(M) {
  if (_protoPatched || !M) return
  _protoPatched = true
  const patches = [
    [M, 'audioStickerMessage', 1074, M.FutureProofMessage],
    [M.StickerMessage, 'audioMessage', 210, M.AudioMessage]
  ]
  for (const item of patches) {
    const type = item[0]
    const field = item[1]
    const tag = item[2]
    const schema = item[3]
    if (!type || !schema) continue
    const origEncode = type.encode
    type.encode = (message, writer) =>
      message[field]
        ? schema.encode(message[field], origEncode(message, writer).uint32(tag).fork()).ldelim()
        : origEncode(message, writer)
  }
}

async function extractAudioM4a(inputBuffer, maxSec) {
  const id = Date.now() + '_' + crypto.randomBytes(3).toString('hex')
  const inPath = join(tmpdir(), 'hza_in_' + id + '.mp4')
  const outPath = join(tmpdir(), 'hza_out_' + id + '.m4a')
  writeFileSync(inPath, inputBuffer)
  try {
    let hasAudio = true
    try {
      const p = spawn('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_type', '-of', 'default=noprint_wrappers=1:nokey=1', inPath])
      let out = ''
      p.stdout.on('data', d => { out += d.toString() })
      await new Promise(r => p.on('close', r))
      hasAudio = out.includes('audio')
    } catch (e) {
      hasAudio = false
    }
    if (hasAudio) {
      await run('ffmpeg', ['-y', '-i', inPath, '-t', String(maxSec || MAX_SECONDS), '-vn', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', outPath], 90000)
    } else {
      await run('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', String(maxSec || 3), '-c:a', 'aac', '-b:a', '128k', outPath], 60000)
    }
    if (!existsSync(outPath)) return null
    const buf = readFileSync(outPath)
    return buf.length ? buf : null
  } finally {
    try { if (existsSync(inPath)) unlinkSync(inPath) } catch (e) {}
    try { if (existsSync(outPath)) unlinkSync(outPath) } catch (e) {}
  }
}

async function sendStickerWithAudio(conn, chat, stickerBuffer, m4aBuffer, seconds, quoted) {
  const { prepareWAMessageMedia } = await import('@whiskeysockets/baileys')
  let audioMessage = null
  if (m4aBuffer) {
    const prepAud = await prepareWAMessageMedia({ audio: m4aBuffer, mimetype: 'audio/mp4', ptt: false, seconds: seconds || 3 }, { upload: conn.waUploadToServer })
    audioMessage = prepAud.audioMessage
  }
  const p = await prepareWAMessageMedia({ sticker: stickerBuffer, isAnimated: true }, { upload: conn.waUploadToServer })
  patchProto(p.constructor)
  const payload = {
    ...p,
    stickerMessage: {
      ...p.stickerMessage,
      height: p.stickerMessage?.height || 512,
      width: p.stickerMessage?.width || 512,
      isAnimated: true,
      ...(audioMessage ? { audioMessage } : {})
    },
    messageContextInfo: { messageSecret: crypto.randomBytes(32) }
  }
  await conn.relayMessage(chat, payload, quoted ? { quoted } : {})
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(LINE + NL + '*⌗╏🪽 حزمـــة متحركـــة مــن بينتريســـت*' + NL + NL + '*⌗╏' + usedPrefix + command + ' لوفي 5*' + NL + '*⌗╏الرقم = عدد الملصقات (1-15)*' + NL + '*⌗╏كل ملصق بيجي بصوته — 10 ثانية أو أقل*' + NL + FOOT + NL + LINE)
  }

  const raw = text.trim()
  let count = 5
  let query = raw
  const numMatch = raw.match(/(?:^|\s)(\d{1,2})$/)
  if (numMatch) {
    count = Math.min(Math.max(parseInt(numMatch[1], 10), 1), 15)
    query = raw.slice(0, numMatch.index).trim()
  }
  if (!query) query = raw

  const checkText = query.toLowerCase().trim()
  if (bannedWords.some(w => checkText.includes(w))) {
    await m.react('🪽')
    return m.reply(LINE + NL + '*⌗╏الكلمات دي مش مسموحة*' + NL + FOOT + NL + LINE)
  }

  await m.react('⏳')
  try {
    const queries = [query, query + ' video', query + ' gif']
    const seen = new Set()
    const all = []
    for (const q of queries) {
      try {
        const r = await searchPinterest(q, 25)
        for (const p of r) {
          if (!seen.has(p.id)) { seen.add(p.id); all.push(p) }
        }
      } catch (e) {
        console.error('[حزمة-متحركة] search ' + q + ': ' + e.message)
      }
      if (all.length >= count * 2 + 4) break
    }
    all.sort((a, b) => (a.video_duration || 999999) - (b.video_duration || 999999))
    const picks = all.slice(0, count)
    if (!picks.length) {
      await m.react('🪽')
      return m.reply(LINE + NL + '*⌗╏مفيش فيديوهات للبحث ده*' + NL + FOOT + NL + LINE)
    }

    const zip = new JSZip()
    const stickersMetadata = []
    const collected = []

    for (let i = 0; i < picks.length; i += 2) {
      const batch = picks.slice(i, i + 2)
      const done = await Promise.all(batch.map(async (pin) => {
        try {
          const vb = await videoBuffer(pin)
          const webp = await videoToAnimatedWebp(vb)
          let audio = null
          try { audio = await extractAudioM4a(vb, MAX_SECONDS) } catch (e) {}
          return { pin, webp, audio }
        } catch (e) {
          console.error('[حزمة-متحركة] ' + e.message)
          return null
        }
      }))
      for (const item of done) {
        if (!item) continue
        const fileName = toB64Url(sha256(item.webp)) + '.webp'
        zip.file(fileName, item.webp)
        stickersMetadata.push({
          fileName,
          isAnimated: true,
          emojis: ['🪽'],
          accessibilityLabel: item.pin.title || '',
          isLottie: false,
          mimetype: 'image/webp'
        })
        collected.push(item)
      }
    }

    if (!collected.length) {
      await m.react('🪽')
      return m.reply(LINE + NL + '*⌗╏مقدرتش أحول ولا فيديو لملصق*' + NL + FOOT + NL + LINE)
    }

    for (const item of collected) {
      try {
        await sendStickerWithAudio(conn, m.chat, item.webp, item.audio, MAX_SECONDS, m)
      } catch (e) {
        console.error('[حزمة-متحركة] send: ' + e.message)
      }
    }

    try {
      const trayBuffer = await makeTrayWebp(collected[0].webp)
      const trayIconFileName = 'tray_icon.webp'
      zip.file(trayIconFileName, trayBuffer)

      const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })
      const packUpload = await uploadToServer(conn, archive, { hkdf: 'WhatsApp Sticker Pack Keys', mediaPath: '/mms/sticker-pack' })
      const thumbnailBuffer = await makeThumbnailJpeg(trayBuffer)
      const thumbUpload = await uploadToServer(conn, thumbnailBuffer, {
        hkdf: 'WhatsApp Sticker Pack Thumbnail Keys',
        mediaPath: '/mms/thumbnail-sticker-pack',
        mediaKey: packUpload.mediaKey
      })

      await conn.relayMessage(m.chat, {
        messageContextInfo: { messageSecret: crypto.randomBytes(32) },
        stickerPackMessage: {
          stickerPackId: 'Pack_' + crypto.randomBytes(8).toString('hex'),
          name: 'Johan Animated',
          publisher: 'MADE BY Johan',
          packDescription: 'ملصقات متحركة من بينتريست — ' + query,
          stickers: stickersMetadata,
          fileLength: packUpload.fileLength,
          fileSha256: packUpload.fileSha256,
          fileEncSha256: packUpload.fileEncSha256,
          mediaKey: packUpload.mediaKey,
          directPath: packUpload.directPath,
          mediaKeyTimestamp: Math.floor(Date.now() / 1000),
          stickerPackSize: packUpload.fileLength,
          stickerPackOrigin: 2,
          trayIconFileName,
          thumbnailDirectPath: thumbUpload.directPath,
          thumbnailSha256: thumbUpload.fileSha256,
          thumbnailEncSha256: thumbUpload.fileEncSha256,
          thumbnailHeight: 252,
          thumbnailWidth: 252,
          imageDataHash: thumbUpload.fileSha256.toString('base64')
        }
      }, { quoted: m })
    } catch (e) {
      console.error('[حزمة-متحركة] pack: ' + e.message)
    }

    await m.react('🪽')
  } catch (e) {
    console.error(e)
    await m.react('🪽')
    await m.reply(LINE + NL + '*⌗╏مش قادر أكمل : ' + e.message + '*' + NL + FOOT + NL + LINE)
  }
}

handler.help = ['حزمة-متحركة <بحث> [العدد]']
handler.tags = ['sticker','section5']
handler.command = /^(حزمة-متحركة|حزمه-متحركه|حزمة-متحركه)$/i
export default handler
