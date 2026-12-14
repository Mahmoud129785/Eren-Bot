// ═══════════════════════════════════════════════════════════
//  plugins/ترحيب.js — ترحيب ووداع بصورة ايرين + زخرفة كانيكي
//  بيشتغل من الهوك الخام (raw) على أحداث الجروب زي _welcome القديم
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pkg from '@whiskeysockets/baileys'
import { DIV, FOOT } from '../core/soso-compat.js'

const { WAMessageStubType } = pkg
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const img = (n) => path.join(ROOT, 'assets/eren', n)
const WING = '๋𝆺🪽𝆺 ๋'

function userOf(raw) {
  try {
    let v = raw
    if (typeof v === 'string' && v.trim().startsWith('{')) {
      const o = JSON.parse(v)
      v = o.phoneNumber || o.jid || o.id || o.lid
    }
    const s = String(v || '')
    const num = (s.split('@')[0] || '').split(':')[0]
    return num ? `${num}@s.whatsapp.net` : ''
  } catch {
    return ''
  }
}

let handler = (m) => m
handler.raw = async function (m, { conn, chat }) {
  try {
    if (!m?.isGroup || !m.messageStubType) return
    const T = WAMessageStubType || {}
    const join = m.messageStubType === T.GROUP_PARTICIPANT_ADD
    const leave = m.messageStubType === T.GROUP_PARTICIPANT_REMOVE || m.messageStubType === T.GROUP_PARTICIPANT_LEAVE
    if (!join && !leave) return
    if (chat && chat.welcome === false) return

    const users = (m.messageStubParameters || []).map(userOf).filter(Boolean)
    if (!users.length) return

    const meta = await conn.groupMetadata(m.chat).catch(() => null)
    const groupName = meta?.subject || 'الجروب'
    const size = meta?.participants?.length || 0

    for (const u of users.slice(0, 3)) {
      const tag = `@${u.split('@')[0]}`
      const body = [
        DIV,
        `*⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 ๋᪶᪲* ${WING}`,
        join ? `*⌗╏أهلاً ${tag}*` : `*⌗╏وداعاً ${tag}*`,
        `*⌗╏الجروب: ${groupName}*`,
        `*⌗╏الأعضاء: ${size}*`,
        join ? `> *⌗╏نوّرت — اكتب .اوامر وشوف الأوامر*` : `> *⌗╏بالتوفيق في مكان تاني*`,
        FOOT,
        DIV,
      ].join('\n')
      const file = join ? 'wings.jpg' : 'main.jpg'
      try {
        await conn.sendMessage(m.chat, { image: fs.readFileSync(img(file)), caption: body, mentions: [u] }, { quoted: m })
      } catch {
        await conn.sendMessage(m.chat, { text: body, mentions: [u] }, { quoted: m })
      }
    }
  } catch {}
}

export default handler
