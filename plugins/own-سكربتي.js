// plugins/own-سكربتي.js — يجهّز ملف السكربت (كود البوت) ويبعته للمطور
// رسالة واحدة للبداية، وبعدها الملف. من غير Sessions ولا data ولا قواعد بيانات.
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import archiver from 'archiver'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const FOOT = '> *⦂ `𝙼𝙰𝙳𝙴 𝙱𝚈` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const box = (t) => `${TOP}\n${t}\n\n${FOOT}\n${TOP}`

const IGNORE = [
  'node_modules/**', '**/node_modules/**', '.git/**', '.npm/**', 'jadibts/**', 'cache/**',
  'Sessions/**', 'data/**', 'logs/**', 'temp/**', 'tmp/**', 'tmp_zips/**', 'media/**',
  'database.json', '**/*.db', '**/*.db-shm', '**/*.db-wal', '**/*.log',
  '**/*.zip', '**/*.tar.gz', '**/.DS_Store',
  // ملفات أسرار مش بتدخل الأرشيف
  '.env', '.npmrc', '**/*.key', '**/*.pem', '**/*.p12',
]

function buildArchive(out) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(out)
    const archive = archiver('zip', { zlib: { level: 9 } })
    let entries = 0
    output.on('close', () => resolve({ entries, bytes: archive.pointer() }))
    output.on('error', reject)
    archive.on('error', reject)
    archive.on('warning', (e) => { if (e.code !== 'ENOENT') reject(e) })
    archive.on('entry', () => { entries += 1 })
    archive.pipe(output)
    archive.glob('**/*', { cwd: ROOT, dot: true, ignore: IGNORE })
    archive.finalize().catch(reject)
  })
}

function checkZip(file) {
  const fd = fs.openSync(file, 'r')
  const size = fs.fstatSync(fd).size
  const head = Buffer.alloc(4)
  fs.readSync(fd, head, 0, 4, 0)
  const tail = Buffer.alloc(Math.min(size, 66000))
  fs.readSync(fd, tail, 0, tail.length, Math.max(0, size - tail.length))
  fs.closeSync(fd)
  const startsOk = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04
  const eocd = tail.includes(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  return { size, startsOk, eocd }
}

const handler = async (m, { conn }) => {
  const out = path.join(os.tmpdir(), `eren-bot-${Date.now()}.zip`)
  try {
    await conn.sendMessage(m.chat, { text: box('*⌗╏بجهـــز ملف السكربـــت...*') }, { quoted: m })

    const { entries, bytes } = await buildArchive(out)
    const info = checkZip(out)
    if (!info.startsOk || !info.eocd || info.size < 1024 || entries < 10) {
      throw new Error(`الملف طلع مش سليم (${entries} ملف، ${(info.size / 1024).toFixed(0)} كيلو)`)
    }

    const mb = (info.size / 1024 / 1024).toFixed(2)
    const name = `eren-bot-${new Date().toISOString().slice(0, 10)}.zip`
    await conn.sendMessage(m.chat, {
      document: fs.readFileSync(out),
      mimetype: 'application/zip',
      fileName: name,
      caption: box(`*⌗╏ملف السكربـــت (${entries} ملف • ${mb} ميجا)*\n*⌗╏من غير Sessions ولا data ولا قواعــد البيانــات*`),
    }, { quoted: m })
    return { entries, bytes: info.size }
  } catch (err) {
    console.error('[سكربتي]', err?.message || err)
    const why = String(err?.message || err).slice(0, 120)
    try { await conn.sendMessage(m.chat, { text: box(`*⌗╏مـــش قــادر أجهـــز الملف : ${why}*`) }, { quoted: m }) } catch {}
    return { error: why }
  } finally {
    try { if (fs.existsSync(out)) fs.unlinkSync(out) } catch {}
  }
}

handler.help = ['سكربتي']
handler.tags = ['owner', 'section10']
handler.command = /^(سكربتي)$/i
handler.owner = true
handler.execOwner = true
export default handler
