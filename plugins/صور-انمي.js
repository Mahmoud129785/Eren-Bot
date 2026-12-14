// ق9 — صور أنمي وشخصيات (مصادر شغالة، زخرفة ايرين)
import { frame, line, title } from './_eren.js'
import { githubList, nekoList, nekosLife, oneBing } from './helpers/pictures.js'

const SOURCES = {
  'ميكاسا': () => githubList('anime-mikasa.json'),
  'هيناتا': () => githubList('anime-hinata.json'),
  'كورومي': () => githubList('anime-kurumi.json'),
  'رونالدو': () => githubList('CristianoRonaldo.json'),
  'كيوت': () => nekoList('neko.txt'),
  'نيكو': () => nekosLife('neko'),
  'وايفو': () => nekosLife('waifu'),
  'ميغومين': () => oneBing('megumin anime wallpaper'),
  'ميد': () => oneBing('anime maid wallpaper'),
  'درايمون': () => oneBing('doraemon wallpaper'),
  'انميز': () => oneBing('anime wallpaper'),
}

const NAMES = { 'ميكاسا': 'ميكاسا', 'هيناتا': 'هيناتا', 'كورومي': 'كورومي', 'رونالدو': 'كريستيانو رونالدو', 'كيوت': 'كيوت', 'نيكو': 'نيكو', 'وايفو': 'وايفو', 'ميغومين': 'ميغومين', 'ميد': 'ميد', 'درايمون': 'درايمون', 'انميز': 'أنمي' }

async function run(c, name) {
  await c.react('\u{1FABD}').catch(() => {})
  try {
    const url = await SOURCES[name]()
    await c.img(url, { caption: frame([title(NAMES[name] || name), line(`.${name}`)]) })
  } catch (e) {
    await c.reply(frame([title(NAMES[name] || name), line('مفيش صورة دلوقتي'), line(String((e && e.message) || e).slice(0, 80))]))
  }
}

// أسماء إنجليزية كانت في بلوجنات كانيكي القديمة — محفوظة هنا كألياس
const ALIASES = { 'ميكاسا': ['mikasa'], 'هيناتا': ['hinata'], 'كورومي': ['kurumi'], 'كيوت': ['neko'] }

const commands = Object.keys(SOURCES).map((name) => ({ command: [name, ...(ALIASES[name] || [])], desc: 'صورة ' + (NAMES[name] || name), run: (c) => run(c, name) }))

export const section = 9
export default { section, commands }
