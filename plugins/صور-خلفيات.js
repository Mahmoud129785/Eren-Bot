// ق9 — خلفيات (بحث صور بينج، زخرفة ايرين)
import { frame, line, quote, title } from './_eren.js'
import { bingImages, oneBing } from './helpers/pictures.js'

const QUERIES = {
  'ببجي': 'pubg wallpaper',
  'جبل': 'mountain wallpaper',
  'كوكب': 'planet wallpaper',
  'سياره': 'car wallpaper',
  'wpmoto': 'motorcycle wallpaper',
  'wpvehiculo': 'vehicle wallpaper',
  'wallhp': 'phone wallpaper',
  'aesthetic': 'aesthetic wallpaper',
  'wpaesthetic2': 'aesthetic wallpaper hd',
  'ciberespacio': 'cyberpunk wallpaper',
  'pentol': 'pentol cartoon wallpaper',
  'coffee': 'coffee wallpaper',
  'جيمينج': 'gaming wallpaper',
  'randomprofile': 'anime profile picture',
  'هكر': 'hacker wallpaper',
  'تكنولوجيا': 'technology wallpaper',
}

const ALL = Object.values(QUERIES)
const pickQ = () => ALL[Math.floor(Math.random() * ALL.length)]

async function run(c, name) {
  await c.react('\u{1FABD}').catch(() => {})
  try {
    const url = await oneBing(QUERIES[name] || name)
    await c.img(url, { caption: frame([title(name), line('.' + name)]) })
  } catch (e) {
    await c.reply(frame([title(name), line('مفيش صورة دلوقتي'), line(String((e && e.message) || e).slice(0, 80))]))
  }
}

const commands = Object.keys(QUERIES).map((name) => ({ command: [name], desc: 'خلفية ' + name, run: (c) => run(c, name) }))

commands.push({
  command: ['خلفيات', 'wall', 'wallpaper'],
  desc: 'خلفيات بأي كلمة',
  run: async (c) => {
    const q = String(c.text || '').trim()
    if (!q) return c.reply(frame([title('خلفيات'), line('اكتب اسم الخلفية'), quote(`${c.prefix}خلفيات Naruto`)]))
    await c.react('\u{1FABD}').catch(() => {})
    try {
      const list = await bingImages(q + ' wallpaper', 20)
      const url = list[Math.floor(Math.random() * list.length)]
      await c.img(url, { caption: frame([title(q.slice(0, 40)), line('.خلفيات ' + q.slice(0, 30))]) })
    } catch (e) {
      await c.reply(frame([title('خلفيات'), line('مفيش نتايج للاسم ده'), line(String((e && e.message) || e).slice(0, 80))]))
    }
  },
})

commands.push({
  command: ['عشوائي'],
  desc: 'خلفية عشوائية',
  run: async (c) => {
    await c.react('\u{1FABD}').catch(() => {})
    try {
      const url = await oneBing(pickQ())
      await c.img(url, { caption: frame([title('خلفية عشوائية'), line('.عشوائي')]) })
    } catch (e) {
      await c.reply(frame([title('خلفية عشوائية'), line('مفيش صورة دلوقتي')]))
    }
  },
})

export const section = 9
export default { section, commands }
