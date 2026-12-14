import fetch from 'node-fetch'

const sessions = {}

const BASE_URL = 'https://api.mail.tm'

function randomPassword(len = 14) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let pass = ''
  for (let i = 0; i < len; i++) pass += chars[Math.floor(Math.random() * chars.length)]
  return pass
}

async function getDomain() {
  const res = await fetch(`${BASE_URL}/domains?page=1`)
  const data = await res.json()
  if (!data['hydra:member']?.length) throw new Error('لا يوجد دومين متاح الآن')
  return data['hydra:member'][0].domain
}

async function createAccount(email, password) {
  const res = await fetch(`${BASE_URL}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: email, password })
  })
  const data = await res.json()
  if (!data.id) throw new Error('فشل إنشاء الحساب: ' + (data['hydra:description'] || JSON.stringify(data)))
  return data
}

async function getToken(email, password) {
  const res = await fetch(`${BASE_URL}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: email, password })
  })
  const data = await res.json()
  if (!data.token) throw new Error('فشل الحصول على التوكن')
  return data.token
}

async function getMessages(token) {
  const res = await fetch(`${BASE_URL}/messages`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const data = await res.json()
  return data['hydra:member'] || []
}

async function getFullMessage(token, id) {
  const res = await fetch(`${BASE_URL}/messages/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  return res.json()
}

function extractContent(full) {
  let text = full.text || ''
  if (!text && full.html) {
    text = full.html
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/\s+/g, ' ')
      .trim()
  }
  return text.trim()
}

let handler = async (m, { conn, command }) => {
  const chatId = m.chat

  if (['stopmail', 'ايقاف', 'إيقاف', 'وقف'].includes(command)) {
    if (sessions[chatId]) {
      clearInterval(sessions[chatId].interval)
      delete sessions[chatId]
      return m.reply('* تم إيقاف مراقبة البريد*')
    }
    return m.reply('* لا توجد جلسة نشطة*')
  }

  if (sessions[chatId]) {
    return m.reply(`* بريـــدك النشـــط:*\n${sessions[chatId].email}\n\n*لإيقـــاف المراقبـــة: ايقاف*`)
  }

  // progress message removed: one reply only (the address)

  try {
    const domain = await getDomain()
    const username = 'user' + Math.random().toString(36).slice(2, 10)
    const email = `${username}@${domain}`
    const password = randomPassword()

    await createAccount(email, password)
    const token = await getToken(email, password)

    await conn.sendMessage(chatId, { text: `* بريـــدك المؤقـــت:*\n${email}\n\n*سيتـــم إرســـال محتـــوى الرسائـــل فقــط عنــد وصولهـــا.*` })

    const lastIds = new Set()
    const initial = await getMessages(token)
    initial.forEach(msg => lastIds.add(msg.id))

    const interval = setInterval(async () => {
      try {
        if (!sessions[chatId]) return clearInterval(interval)

        const messages = await getMessages(token)
        for (const msg of messages) {
          if (lastIds.has(msg.id)) continue
          lastIds.add(msg.id)

          const full = await getFullMessage(token, msg.id)
          const content = extractContent(full)

          if (content) {
            await conn.sendMessage(chatId, { text: content })
          }
        }
      } catch (_) {}
    }, 10000)

    sessions[chatId] = { email, token, lastIds, interval }

  } catch (err) {
    await m.reply(`* خطــأ:* ${err.message}`)
  }
}

handler.help = ['تيمب ميل', 'إيميل مؤقت']
handler.tags = ['tools']
handler.command = ['tempmail', 'بريد', 'ايميل', 'إيميل', 'mail', 'stopmail', 'ايقاف', 'إيقاف', 'وقف']

export default handler