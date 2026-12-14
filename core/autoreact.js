// Auto-react to new posts in the bot channels (main bot + all sub-bots)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'autoreact.json')
import { CHANNEL_IDS } from './channel.js'
const EMOJI = '🪽'

export function isOn() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')).on === true } catch { return false }
}
export function setOn(v) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify({ on: !!v }))
  return !!v
}
const chans = () => CHANNEL_IDS
const seen = new Set()

export async function subscribe(sock) {
  if (!isOn() || !sock.user) return
  for (const jid of chans()) { try { await sock.subscribeNewsletterUpdates?.(jid) } catch {} }
}

export function attachAutoReact(sock) {
  if (!sock?.ev) return
  try { if (sock._arUpsert) sock.ev.off('messages.upsert', sock._arUpsert) } catch {}
  try { if (sock._arConn) sock.ev.off('connection.update', sock._arConn) } catch {}
  sock._arUpsert = async ({ messages }) => {
    try {
      if (!isOn()) return
      const list = chans()
      for (const m of messages || []) {
        const jid = m?.key?.remoteJid
        if (!jid || !list.includes(jid)) continue
        if (m.key.fromMe) continue
        const ts = Number(m.messageTimestamp?.low ?? m.messageTimestamp ?? 0)
        if (ts && Date.now() / 1000 - ts > 120) continue   // old post replayed after reconnect
        const sid = m.key.server_id || (/^\d+$/.test(String(m.key.id || '')) ? m.key.id : '')
        if (!sid) continue
        const me = String(sock.user?.id || '').split(':')[0].split('@')[0]
        const tag = `${me}|${jid}|${sid}`
        if (seen.has(tag)) continue
        seen.add(tag)
        if (seen.size > 2000) seen.delete(seen.values().next().value)
        try { await sock.newsletterReactMessage(jid, String(sid), EMOJI) } catch { seen.delete(tag) }
      }
    } catch {}
  }
  try { clearInterval(sock._arTimer) } catch {}
  // WhatsApp live updates last only ~90s per subscription, so renew every 60s
  sock._arTimer = setInterval(() => { if (isOn() && sock.user && sock.ws?.socket?.readyState === 1) subscribe(sock) }, 60000)
  sock._arTimer.unref?.()
  sock._arConn = (u) => {
    if (u?.connection === 'open') void subscribe(sock)
    if (u?.connection === 'close') {
      clearInterval(sock._arTimer)
      sock.ev.off('messages.upsert', sock._arUpsert)
      sock.ev.off('connection.update', sock._arConn)
    }
  }
  sock.ev.on('messages.upsert', sock._arUpsert)
  sock.ev.on('connection.update', sock._arConn)
  if (sock.user) subscribe(sock)
}
