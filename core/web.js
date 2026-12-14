// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/web.js')).catch(() => {}) } catch {}
import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { freddyJadiBot } from '../plugins/sockets-serbot.js'
import { startTunnel } from './tunnel.js'

const __dirname = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SUB_DIR = path.join(__dirname, 'jadibts')
import crypto from 'crypto'
// apiSecret من Johan_Settings.js. لو فاضي بيتولد سر مؤقت للجلسة دي بس.
const API_SECRET = global.apiSecret || crypto.randomBytes(16).toString('hex')
if (!global.apiSecret) console.log('[web] apiSecret فاضي في Johan_Settings.js — اتولد سر مؤقت للجلسة دي بس')
const MAX_BOTS = Number(global.maxBots ?? 50)
const DATA = path.join(__dirname, 'data')
const SF = path.join(DATA, 'stats.json')
let ST = { users: {}, days: {} }
try { ST = JSON.parse(fs.readFileSync(SF, 'utf8')) } catch {}
const save = () => { try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(SF, JSON.stringify(ST)) } catch {} }
const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10)
const markReg = (n) => { if (!ST.users[n]) { ST.users[n] = { r: Date.now() }; save() } }
const markInst = (n, t = Date.now()) => {
  markReg(n)
  const u = ST.users[n]
  if (!u.i) { u.i = t; const k = dayKey(t); ST.days[k] = (ST.days[k] || 0) + 1; save() }
}
const mask = (n) => n.slice(0, 4) + '****' + n.slice(-2)
const visitors = new Map()
const hits = new Map() // ip -> [timestamps]
const pairJobs = new Map() // number -> { token, pending, code, error, at }
const PAIR_TOKEN_TTL = 10 * 60 * 1000

// مقارنة ثابتة الزمن عشان التوكن مايتسربش بالقياس
function sameToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  try { return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)) } catch { return false }
}

const connectedBots = () => (global.conns || []).filter((c) => c?.user)
const isConnected = (num) => connectedBots().some((c) => (c.user.id || '').split(':')[0].split('@')[0] === num)

function rateLimited(ip) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 5 // 5 محاولات كل 10 دقايق لكل IP
}

function requestCode(num) {
  return new Promise((resolve, reject) => {
    const dir = path.join(SUB_DIR, num)
    fs.mkdirSync(dir, { recursive: true })
    const timer = setTimeout(() => reject(new Error('timeout')), 60000)
    freddyJadiBot({
      pathfreddyJadiBot: dir,
      m: null,
      conn: global.conn,
      args: [],
      usedPrefix: '/',
      command: 'تنصيب',
      fromCommand: false,
      phone: num,
      onCode: (err, code) => {
        clearTimeout(timer)
        err ? reject(err) : resolve(code)
      },
    }, num).catch((e) => { clearTimeout(timer); reject(e) })
  })
}

export function startWeb(port) {
  const app = express()
  app.set('trust proxy', true)
  app.use(express.json({ limit: '1kb' }))
  // ping/stats بس هما اللي محتاجين السر. الربط العام (pair/status) مفتوح للصفحة
  app.use('/api', (req, res, next) => {
    const open = req.path === '/pair' || req.path.startsWith('/status/')
    if (open) return next()
    if (req.headers['x-api-secret'] !== API_SECRET) return res.status(403).json({ ok: false, error: 'forbidden' })
    next()
  })
  app.use(express.static(path.join(__dirname, 'install-site', 'embedded-public')))

  // الطلب بيرجع 202 فورًا + توكن عشوائي مربوط بالمهمة دي بس. الكود بيتولد في الخلفية.
  app.post('/api/pair', (req, res) => {
    res.set('Cache-Control', 'no-store')
    const num = String(req.body?.number || '').replace(/\D/g, '')
    const given = String(req.body?.token || '')
    if (num.length < 8 || num.length > 15) return res.status(400).json({ ok: false, error: 'رقم غير صالح، اكتبه بصيغة دولية بدون + (مثال: 96879361xxxx)' })
    markReg(num)
    if (isConnected(num)) { markInst(num); return res.status(202).json({ ok: true, pending: false, connected: true }) }
    const running = pairJobs.get(num)
    if (running) {
      // نفس المتصفح اللي عنده التوكن يقدر يكمّل، أي حد تاني مش بياخد حاجة
      if (given && sameToken(given, running.token)) return res.status(202).json({ ok: true, pending: true, token: running.token })
      return res.status(202).json({ ok: true, pending: true })
    }
    if (rateLimited(req.ip)) return res.status(429).json({ ok: false, error: 'محاولات كثيرة، حاول بعد شوي' })
    if (connectedBots().length >= MAX_BOTS) return res.status(503).json({ ok: false, error: 'السيرفر ممتلئ حالياً' })
    if (!global.conn?.user) return res.status(503).json({ ok: false, error: 'البوت الرئيسي غير متصل بعد' })

    const token = crypto.randomBytes(24).toString('base64url')
    pairJobs.set(num, { token, pending: true, code: null, error: null, at: Date.now() })
    setTimeout(() => {
      const j = pairJobs.get(num)
      if (j && j.token === token) pairJobs.delete(num)
    }, PAIR_TOKEN_TTL)

    ;(async () => {
      try {
        const dir = path.join(SUB_DIR, num)
        if (fs.existsSync(dir) && !fs.existsSync(path.join(dir, 'creds.json'))) fs.rmSync(dir, { recursive: true, force: true })
        const code = await requestCode(num)
        const j = pairJobs.get(num)
        if (!j || j.token !== token) return
        pairJobs.set(num, { token, pending: false, code, error: null, at: Date.now() })
        console.log('[web] pairing code ready for', mask(num))
      } catch (e) {
        console.error('web pair error:', e?.message || e)
        const j = pairJobs.get(num)
        if (!j || j.token !== token) return
        pairJobs.set(num, { token, pending: false, code: null, error: 'تعذّر توليد الكود، تأكد من الرقم وحاول مرة ثانية', at: Date.now() })
      }
    })()
    return res.status(202).json({ ok: true, pending: true, token })
  })

  // الكود مبيطلعش غير لصاحب التوكن، ومبيتكاش
  app.get('/api/status/:number', (req, res) => {
    res.set('Cache-Control', 'no-store')
    const n = String(req.params.number).replace(/\D/g, '')
    const token = String(req.get('x-pair-token') || '')
    const job = pairJobs.get(n)
    if (!job || !token || !sameToken(token, job.token)) return res.status(403).json({ ok: false, error: 'forbidden' })
    if (isConnected(n)) {
      markInst(n)
      pairJobs.delete(n) // المهمة خلصت: التوكن بيموت معاها
      return res.json({ connected: true, pending: false, code: null, error: null })
    }
    res.json({
      connected: false,
      pending: Boolean(job.pending),
      code: job.code || null,
      error: job.error || null,
    })
  })

  app.post('/api/ping', (req, res) => {
    const id = String(req.body?.id || '').slice(0, 40)
    if (id) visitors.set(id, Date.now())
    res.json({ ok: true })
  })

  app.get('/api/stats', (req, res) => {
    const now = Date.now()
    for (const [k, t] of visitors) if (now - t > 45000) visitors.delete(k)
    const us = Object.entries(ST.users)
    const inst = us.filter(([, u]) => u.i)
    const days = [...Array(7)].map((_, j) => { const d = dayKey(now - (6 - j) * 864e5); return { d: d.slice(5), n: ST.days[d] || 0 } })
    res.json({
      ok: true,
      online: visitors.size,
      today: ST.days[dayKey()] || 0,
      total: inst.length,
      registered: us.length,
      active: connectedBots().length,
      uptime: Math.round(process.uptime()),
      days,
      recent: inst.sort((a, b) => b[1].i - a[1].i).slice(0, 12).map(([n, u]) => ({ n: mask(n), t: u.i })),
    })
  })

  // لو المنفذ مشغول بنجرب اللي بعده بدل ما البوت يقع
  const listenWithFallback = (rawPort, tries = 20) => {
    const tryPort = Number(rawPort)
    if (!Number.isInteger(tryPort) || tryPort < 1 || tryPort > 65535) {
      console.error('[web] port not usable for the install site:', rawPort)
      return
    }
    const srv = app.listen(tryPort, '0.0.0.0', () => {
      global.__webPort = tryPort
      console.log(`🌐 موقع التنصيب شغال على المنفذ ${tryPort}`)
      startTunnel(tryPort)
    })
    srv.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && tries > 0 && tryPort < 65535) {
        console.log(`⚠️ المنفذ ${tryPort} مشغول، بجرب ${tryPort + 1}`)
        try { srv.close() } catch {}
        return listenWithFallback(tryPort + 1, tries - 1)
      }
      console.error('[web] تعذّر تشغيل موقع التنصيب:', err.message)
    })
  }
  listenWithFallback(port)

  // سجّل الجلسات المحفوظة سابقاً في الإحصائيات (تاريخ الإنشاء الحقيقي)
  try {
    for (const d of fs.existsSync(SUB_DIR) ? fs.readdirSync(SUB_DIR) : []) {
      const cf = path.join(SUB_DIR, d, 'creds.json')
      if (fs.existsSync(cf) && !(ST.users[d] && ST.users[d].i)) markInst(d, fs.statSync(cf).birthtimeMs || fs.statSync(cf).mtimeMs)
    }
  } catch {}

  // رجّع البوتات الفرعية المحفوظة بعد إعادة التشغيل
  setTimeout(() => {
    if (!fs.existsSync(SUB_DIR)) return
    for (const d of fs.readdirSync(SUB_DIR)) {
      if (global.stoppedBots?.has(d)) continue
      const p = path.join(SUB_DIR, d)
      if (fs.existsSync(path.join(p, 'creds.json'))) {
        freddyJadiBot({ pathfreddyJadiBot: p, m: null, conn: global.conn, args: [], usedPrefix: '/', command: 'jadibot', fromCommand: false }, d).catch(console.error)
      }
    }
  }, 15000)
}