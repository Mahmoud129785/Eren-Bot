// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/tunnel.js')).catch(() => {}) } catch {}
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'

const __dirname = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BIN_DIR = path.join(__dirname, 'bin')
const BIN = path.join(BIN_DIR, 'cloudflared')

async function publishUrl(url) {
  const vercel = global.vercel || {}
  const VERCEL_TOKEN = vercel.token
  const EDGE_CONFIG_ID = vercel.edgeConfigId
  const VERCEL_TEAM_ID = vercel.teamId
  if (!VERCEL_TOKEN || VERCEL_TOKEN.startsWith('ضع_') || !EDGE_CONFIG_ID) return console.log('ℹ️ حط vercel.token و vercel.edgeConfigId في Johan_Settings.js عشان رابط النفق يتنشر على Vercel (اتخطى)')
  try {
    const q = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : ''
    const r = await fetch(`https://api.vercel.com/v1/edge-config/${EDGE_CONFIG_ID}/items${q}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${VERCEL_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ operation: 'upsert', key: 'backend', value: url }] }),
    })
    console.log(r.ok ? '✅ تم تحديث عنوان البوت في Vercel' : `❌ فشل تحديث Vercel: HTTP ${r.status} ${await r.text()}`)
  } catch (e) {
    console.error('❌ فشل تحديث Vercel:', e.message)
  }
}

async function ensureBinary() {
  if (fs.existsSync(BIN)) return
  const arch = process.arch === 'arm64' ? 'arm64' : 'amd64'
  const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${arch}`
  console.log(`⬇️  جاري تحميل cloudflared (${arch})...`)
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok) throw new Error(`فشل التحميل: HTTP ${res.status}`)
  fs.mkdirSync(BIN_DIR, { recursive: true })
  fs.writeFileSync(BIN, Buffer.from(await res.arrayBuffer()))
  fs.chmodSync(BIN, 0o755)
  console.log('✅ تم تحميل cloudflared')
}

export async function startTunnel(port) {
  if (global.tunnelEnabled === false) return
  try {
    await ensureBinary()
  } catch (e) {
    console.error('❌ تعذّر تجهيز cloudflared:', e.message)
    return
  }

  // توكن نفق دائم من Cloudflare: cfTunnelToken في Johan_Settings.js
  const args = global.cfTunnelToken
    ? ['tunnel', '--no-autoupdate', '--protocol', 'http2', 'run', '--token', global.cfTunnelToken]
    : ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', `http://localhost:${port}`]

  const run = () => {
    const p = spawn(BIN, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const onData = (d) => {
      const m = d.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)
      if (m) {
        global.siteUrl = m[0]
        console.log(`\n🌍 رابط النفق: ${m[0]}\n`)
        publishUrl(m[0])
      }
    }
    p.stdout.on('data', onData)
    p.stderr.on('data', onData)
    p.on('exit', (code) => {
      console.log(`⚠️ النفق وقف (code ${code}) — إعادة تشغيل بعد 5 ثواني`)
      setTimeout(run, 5000)
    })
  }
  run()
}