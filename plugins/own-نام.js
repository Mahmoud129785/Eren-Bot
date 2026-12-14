/**
 * نام / اصحى — وضع النوم (لكل بوت لوحده)
 * Code By Johan Dev
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path'

const STATE = join(process.cwd(), '.sleep-state.json')
const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const NL = String.fromCharCode(10)
const box = (...lines) => TOP + NL + lines.join(NL) + NL + TOP + NL + FOOT
const line = (t) => '*⌗╏' + t + '*'

function botKey(conn) {
  const id = conn?.user?.id || conn?.user?.jid || conn?.user?.lid || 'main'
  return String(id).split(':')[0]
}

function readAll() {
  try {
    if (!existsSync(STATE)) return {}
    const o = JSON.parse(readFileSync(STATE, 'utf8'))
    return o && typeof o === 'object' ? o : {}
  } catch (e) {
    return {}
  }
}

function getState(key) {
  const all = readAll()
  const s = all[key]
  if (!s) return null
  if (s.until && Date.now() > s.until) {
    delete all[key]
    try { writeFileSync(STATE, JSON.stringify(all)) } catch (e) {}
    return null
  }
  return s
}

function setState(key, obj) {
  const all = readAll()
  all[key] = obj
  try { writeFileSync(STATE, JSON.stringify(all)) } catch (e) {}
}

function clearState(key) {
  const all = readAll()
  if (!(key in all)) return false
  delete all[key]
  try { writeFileSync(STATE, JSON.stringify(all)) } catch (e) {}
  return true
}

function isInstaller(m, isOwner, conn) {
  if (isOwner || m.fromMe) return true
  const self = botKey(conn)
  const sender = String(m.sender || '').split(':')[0].split('@')[0]
  return Boolean(self) && (sender === self || String(m.chat || '').includes(self))
}

const WAKE_RE = /^[.!#/]?(اصحى)$/i

export async function raw(m, { isOwner, conn }) {
  if (!m) return
  const key = botKey(conn)
  const s = getState(key)
  if (!s) return
  const text = (m.text || m.body || '').toString().trim()
  if (isInstaller(m, isOwner, conn) && WAKE_RE.test(text)) {
    clearState(key)
    try { await m.reply(box(line('رجعت اشتغلت 🪽'), line('البوت شغال تاني'))) } catch (e) {}
    return
  }
  m.text = ''
  m.body = ''
}

let handler = async (m, { text, usedPrefix, command, isOwner, conn }) => {
  const key = botKey(conn)
  const cmd = String(command || '').toLowerCase()
  const isWakeCmd = /^(اصحى)$/i.test(cmd)

  if (!isInstaller(m, isOwner, conn)) {
    return m.reply(box(line('الأمر ده للمنصّب بس')))
  }

  if (isWakeCmd) {
    const had = clearState(key)
    if (!had) return m.reply(box(line('البوت صاحي أصلاً 🪽')))
    return m.reply(box(line('رجعت اشتغلت 🪽'), line('البوت شغال تاني')))
  }

  const minutes = parseInt(String(text || '').trim(), 10)
  const mins = Number.isFinite(minutes) && minutes > 0 ? Math.min(minutes, 1440) : 0
  const until = mins ? Date.now() + mins * 60000 : 0

  setState(key, { until, at: Date.now() })

  return m.reply(box(
    line('البوت دخل وضع النوم 🪽'),
    mins ? line('هيرجع لوحده بعد ' + mins + ' دقيقة') : line('فضل نايم لحد ما تكتب ' + usedPrefix + 'اصحى'),
    line('اكتب ' + usedPrefix + 'اصحى عشان يشتغل تاني')
  ))
}

handler.help = ['نام', 'اصحى']
handler.tags = ['owner','section10']
handler.owner = true
handler.command = /^(نام|نوم|اصحى)$/i
export default handler
