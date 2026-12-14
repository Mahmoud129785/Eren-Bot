// plugins/ق12-توليد.js — القسم 12: توليد الصور والفيديو (API بتاعنا)
import { apiPost, frame, line, quote, title, media } from './_eren.js'

const ENGINES = [['duck', 'Duck'], ['flux', 'Flux'], ['nano_banana', 'Nano Banana']]
const ENGINE_NAME = Object.fromEntries(ENGINES)

async function gen(c, prompt, model) {
  if (!prompt) return c.reply(frame([title('توليد صورة'), line('اكتب وصف الصورة'), quote(`${c.prefix}تخيل قطة على سطح في القاهرة`)]))
  await c.react('\u{1FABD}').catch(() => {})
  const r = await apiPost('/ai-tools/image', { prompt, model, aspect_ratio: '1:1', output_format: 'png' })
  const url = r.url || r.image || r.output || r.result?.url || (Array.isArray(r.images) ? r.images[0] : '')
  if (!url) return c.reply(frame([title('توليد صورة'), line('الـAPI رجّع رد من غير صورة')]))
  try { const buf = await media(url); await c.img(buf, frame([line(prompt.slice(0, 120)), line(`المحرك: ${ENGINE_NAME[model] || model}`)])) }
  catch { await c.img(url, frame([line(prompt.slice(0, 120))])) }
}

const commands = [
  { command: ['تخيل', 'imagine'], desc: 'توليد صورة — Duck', run: (c) => gen(c, String(c.text || '').trim(), 'duck') },
  { command: ['تخيل-فلوكس', 'flux'], desc: 'توليد صورة — Flux', run: (c) => gen(c, String(c.text || '').trim(), 'flux') },
  { command: ['تخيل-نانو', 'nano'], desc: 'توليد صورة — Nano Banana', run: (c) => gen(c, String(c.text || '').trim(), 'nano_banana') },
  { command: ['محركات'], desc: 'المحركات المتاحة', run: async (c) => c.reply(frame([title('المحركات'), ...ENGINES.map(([id, n]) => line(`${n} — ${id}`)), quote(`${c.prefix}تخيل-فلوكس وصف الصورة`)])) },
]

export const section = 12
export default { section, commands }
