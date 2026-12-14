import pkg from "@whiskeysockets/baileys"
import { downloadContentFromMessage, normalizeMessageContent } from "@whiskeysockets/baileys"
const { generateWAMessageFromContent } = pkg

const STATUS_CACHE_KEY = "__zentso_status_cache_v1"
const WAIT_FOR_STATUS_MS = 12000
const MAX_CACHE_PER_USER = 20

function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "")
  if (digits.startsWith("00")) return digits.slice(2)
  return digits
}

function unwrap(message) {
  let current = normalizeMessageContent(message) || message || {}
  for (let i = 0; i < 5; i += 1) {
    const wrapper = current?.ephemeralMessage?.message || current?.viewOnceMessage?.message || current?.viewOnceMessageV2?.message
    if (!wrapper) break
    current = normalizeMessageContent(wrapper) || wrapper
  }
  return current || {}
}

function mediaFromMessage(webMessage) {
  const content = unwrap(webMessage?.message || webMessage)
  if (content.imageMessage) return { type: "image", content: content.imageMessage }
  if (content.videoMessage) return { type: "video", content: content.videoMessage }
  if (content.audioMessage) return { type: "audio", content: content.audioMessage }
  if (content.documentMessage) return { type: "document", content: content.documentMessage }
  if (content.extendedTextMessage?.text || content.conversation) {
    return { type: "text", text: content.extendedTextMessage?.text || content.conversation }
  }
  return null
}

function participantOf(message) {
  return message?.key?.participant || message?.participant || message?.key?.remoteJid || ""
}

function getCache() {
  if (!globalThis[STATUS_CACHE_KEY]) globalThis[STATUS_CACHE_KEY] = new Map()
  return globalThis[STATUS_CACHE_KEY]
}

function addToCache(message) {
  if (message?.key?.remoteJid !== "status@broadcast") return false
  const jid = participantOf(message)
  const phone = normalizePhone(jid.split("@")[0].split(":")[0])
  if (!phone) return false
  const extracted = mediaFromMessage(message)
  if (!extracted) return false
  const cache = getCache()
  const list = cache.get(phone) || []
  list.unshift({ message, extracted, receivedAt: Date.now() })
  cache.set(phone, list.slice(0, MAX_CACHE_PER_USER))
  return true
}

function installListener(conn) {
  if (!conn || conn.__zentsoStatusListenerInstalled) return
  conn.__zentsoStatusListenerInstalled = true
  conn.ev.on("messages.upsert", ({ messages = [] }) => {
    for (const message of messages) addToCache(message)
  })
  conn.ev.on("messages.update", (updates = []) => {
    for (const update of updates) if (update.update?.status || update.key?.remoteJid === "status@broadcast") addToCache(update)
  })
}

async function waitForCachedStatus(conn, phone, timeout = WAIT_FOR_STATUS_MS) {
  installListener(conn)
  const cache = getCache()
  if (cache.get(phone)?.length) return cache.get(phone)
  return new Promise((resolve) => {
    const started = Date.now()
    const timer = setInterval(() => {
      const found = cache.get(phone)
      if (found || Date.now() - started >= timeout) {
        clearInterval(timer)
        resolve(found || null)
      }
    }, 250)
  })
}

async function streamToBuffer(message, type) {
  const stream = await downloadContentFromMessage(message, type)
  const chunks = []
  let total = 0
  for await (const chunk of stream) {
    total += chunk.length
    if (total > 80 * 1024 * 1024) throw new Error("الحالــة أكبــر مــن 80 ميجــا واتوقّفــت")
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function sendSingleStatus(conn, chat, entry, quoted) {
  const { extracted } = entry
  if (extracted.type === "text") {
    await conn.sendMessage(chat, { text: `*حالـــة الرقـــم:*\n\n${extracted.text}` }, { quoted })
    return
  }
  const buffer = await streamToBuffer(extracted.content, extracted.type)
  const mime = extracted.content.mimetype || (extracted.type === "image" ? "image/jpeg" : extracted.type === "video" ? "video/mp4" : "application/octet-stream")
  const caption = `*التاريخ:* ${new Date(entry.receivedAt).toLocaleString("ar")}`
  if (extracted.type === "image") await conn.sendMessage(chat, { image: buffer, mimetype: mime, caption }, { quoted })
  else if (extracted.type === "video") await conn.sendMessage(chat, { video: buffer, mimetype: mime, caption }, { quoted })
  else if (extracted.type === "audio") await conn.sendMessage(chat, { audio: buffer, mimetype: mime, ptt: Boolean(extracted.content.ptt) }, { quoted })
  else await conn.sendMessage(chat, { document: buffer, mimetype: mime, fileName: extracted.content.fileName || "whatsapp-status.bin", caption }, { quoted })
}

async function sendStatusList(conn, m, entries, phone, prefix) {
  const rows = entries.map((e, i) => ({
    id: `${prefix}ستوري-اختيار ${i}`,
    title: `استوري ${i + 1}`,
    description: `النـــوع: ${e.extracted.type} | ${new Date(e.receivedAt).toLocaleString("ar")}`
  }))
  rows.push({ id: `${prefix}ستوري-الكل`, title: 'ابعــت الكــل', description: `إرسال ${entries.length} استوري` })

  const caption = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*ستوريهـــات الرقـــم*\n*˼🪽˹┆الرقـــم:⌗╏${phone}*\n*˼🪽˹┆العـــدد:⌗╏${entries.length}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`

  const btn = {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: 'اختــار الستــوري',
      sections: [{ title: 'الستوريهــات المتاحــة', rows }]
    })
  }

  const msg = generateWAMessageFromContent(m.chat, {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          body: { text: caption },
          footer: { text: 'Status Downloader' },
          nativeFlowMessage: { buttons: [btn] }
        }
      }
    }
  }, { userJid: conn.user.jid, quoted: m })

  return conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  installListener(conn)

  if (!globalThis.__zentso_status_flow) globalThis.__zentso_status_flow = {}
  const now = Date.now()
  for (const chat in globalThis.__zentso_status_flow) {
    if (now - globalThis.__zentso_status_flow[chat].ts > 10 * 60 * 1000) {
      delete globalThis.__zentso_status_flow[chat]
    }
  }

  if (command === 'ستوري-اختيار') {
    const idx = parseInt(String(text || '').trim(), 10)
    const st = globalThis.__zentso_status_flow[m.chat]
    if (!st || !st.entries || !st.entries[idx]) return m.reply('*الستــوري مش موجــود أو الجلســة انتهــت*')
    try {
      await m.react?.('⏳')
      await sendSingleStatus(conn, m.chat, st.entries[idx], m)
      await m.react?.('🪽')
    } catch (e) {
      await m.react?.('🪽')
      m.reply(`*تعـــذر الإرســـال:* ${e.message}`)
    }
    return
  }

  if (command === 'ستوري-الكل') {
    const st = globalThis.__zentso_status_flow[m.chat]
    if (!st || !st.entries || !st.entries.length) return m.reply('*مفيــش ستوريهــات*')
    try {
      await m.react?.('⏳')
      for (const entry of st.entries) {
        try { await sendSingleStatus(conn, m.chat, entry, m) } catch (e) {}
      }
      await m.react?.('🪽')
    } catch (e) {
      await m.react?.('🪽')
      m.reply(`*تعـــذر الإرســـال:* ${e.message}`)
    }
    return
  }

  const phone = normalizePhone(text)
  if (!phone) return m.reply(`*الاستخـــدام: ${usedPrefix}${command} 201XXXXXXXXX*`)
  try {
    await m.react?.("⏳")
    const entries = await waitForCachedStatus(conn, phone)
    if (!entries || !entries.length) {
      await m.react?.("🪽")
      return m.reply("*مفيــش حالــة وصلت للرقــم ده. اتأكــد إن الحســاب متوصّــل وإن البوت مسموح ليه يشــوف الحالــة.*")
    }

    if (entries.length === 1) {
      await sendSingleStatus(conn, m.chat, entries[0], m)
      await m.react?.("🪽")
      return
    }

    globalThis.__zentso_status_flow[m.chat] = { entries, phone, ts: Date.now() }
    await sendStatusList(conn, m, entries, phone, usedPrefix)
    await m.react?.("🪽")
  } catch (error) {
    await m.react?.("🪽")
    await m.reply(`*تعـــذر حفــظ الحالـــة:* ${error instanceof Error ? error.message : String(error)}`)
  }
}

handler.help = ["حفظ_استوري <رقم دولي>"]
handler.tags = ["owner", "downloader",'section10']
handler.owner = true
handler.command = /^(ستوري|حفظ-استوري|حفظ_حالة|status_save|ستوري-اختيار|ستوري-الكل)$/i
handler.limit = 1

export default handler