import { lstat, unlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { deco } from '../core/deco.js'

const pluginsDir = fileURLToPath(new URL('./', import.meta.url))

async function handler(m, { isROwner, usedPrefix, command, text }) {
  if (!isROwner) return
  const input = typeof text === 'string' ? text.trim() : ''
  if (!input) return m.reply(deco(`اكتب اسم ملف البلوجن اللي عايز تمسحه. مثال: ${(usedPrefix || '.') + (command || 'ح')} example.js`))
  if (/[\/\\\x00-\x1f\x7f]/.test(input) || input === '.' || input === '..') return m.reply(deco('اكتب اسم الملف فقط، من غير أي مسار.'))
  const filename = input.endsWith('.js') ? input : input + '.js'
  const target = path.join(pluginsDir, filename)
  try {
    const st = await lstat(target)
    if (!st.isFile() || st.isSymbolicLink()) return m.reply(deco('المسموح حذف ملف JavaScript مباشر داخل plugins فقط.'))
    await unlink(target)
  } catch (e) {
    if (e.code === 'ENOENT') return m.reply(deco(`ملف البلوجن مش موجود: ${filename}`))
    if (['EACCES', 'EPERM'].includes(e.code)) return m.reply(deco(`البوت ما عندوش صلاحية يحذف ${filename}.`))
    return m.reply(deco(`تعذّر حذف ${filename}.`))
  }
  return m.reply(deco(`اتحذف ملف البلوجن ${filename}.`))
}
handler.help = ['ح <اسم الملف>']
handler.tags = ['owner', 'section10']
handler.command = /^(ح|dp|باتش-حذف)$/i
handler.rowner = true
handler.execOwner = true
export default handler
