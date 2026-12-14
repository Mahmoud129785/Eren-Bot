/**
 * EREN BOT - dependency check that runs before any third-party import.
 * Present? One existsSync pass, no npm call. Missing? One npm install.
 */
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const REQUIRED = ['@whiskeysockets/baileys', 'cfonts', 'express', 'pino', 'chalk']

const installed = (pkg) => existsSync(path.join(ROOT, 'node_modules', ...pkg.split('/'), 'package.json'))

export function ensureDependencies() {
  const missing = REQUIRED.filter((p) => !installed(p))
  if (!missing.length) return
  console.log(`[boot] missing packages (${missing.join(', ')}) - running npm install --omit=dev --no-audit --no-fund ...`)
  const res = spawnSync('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: process.env,
  })
  if (res.error && res.error.code === 'ENOENT') {
    console.error('[boot] npm is not on PATH - install Node.js (it ships npm) or run manually:')
    console.error(`        cd ${ROOT} && npm install --omit=dev`)
    process.exit(1)
  }
  if (res.stdout) process.stdout.write(res.stdout)
  if (res.stderr) process.stderr.write(res.stderr)
  const out = `${res.stdout || ''}\n${res.stderr || ''}`
  if (res.status !== 0) {
    if (/EACCES|EPERM|EROFS|read-only file system/i.test(out)) {
      console.error(`[boot] install failed on permissions: ${ROOT} is not writable for this user.`)
      console.error(`[boot] start the bot as a user that can write there, or install once: cd ${ROOT} && npm install --omit=dev`)
    } else {
      console.error(`[boot] npm install failed (exit ${res.status}) - see the message above. Manually: cd ${ROOT} && npm install --omit=dev`)
    }
    process.exit(1)
  }
  const still = REQUIRED.filter((p) => !installed(p))
  if (still.length) {
    console.error(`[boot] still missing after install: ${still.join(', ')} - check npm output above.`)
    process.exit(1)
  }
  console.log('[boot] install finished - continuing boot.')
}
