// @johan
import axios from 'axios'
import { createHash, randomUUID } from 'crypto'

let handler = async (m, { conn, args, command }) => {
  let [module = 'SUMMARIZE', ...rest] = args
  let inputText = rest.join(' ').trim()

  if (!inputText) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏طريقـــة استخـــدام الأمـــر .${command}*\n\n*تقـــدر تستخـــدم واحـــدة مــن الوحـــدات دي*\n\n*⌗╏᥉ᥙmmᥲꭇ𝗂zᥱ – لتلخيـــص النصـــوص*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} ᥉ᥙmmᥲꭇ𝗂zᥱ هــذا نــص طويـــل يحتـــاج تلخيـــصًا*\n\n*⌗╏𝗍ꭇᥲᥒ᥉ᥣᥲ𝗍ᥱ – للترجمـــة إلــى لغــة أخـــرى*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} 𝗍ꭇᥲᥒ᥉ᥣᥲ𝗍ᥱ ᥱᥒ𝗀ᥣ𝗂᥉һ | السلـــام عليكـــم*\n\n*⌗╏𝗍᥆ᥒᥱ – لتغييـــر نغمـــة النـــص*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} 𝗍᥆ᥒᥱ 𝖿ꭇ𝗂ᥱᥒժᥣᥡ | كيــف حالـــك؟*\n*أو نغمـــة مخصصـــة*\n*⌗╏.${command} 𝗍᥆ᥒᥱ ᥆𝗍һᥱꭇ | ᥉һᥡ | مرحـــبًا*\n\n*⌗╏ꭇᥱρᥣᥡ – للـــرد بنمـــط معيـــن*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} ꭇᥱρᥣᥡ mᥱժ𝗂ᥙm | مــا رأيـــك؟*\n*⌗╏(الأنمـــاط : ᥉һ᥆ꭇ𝗍, mᥱժ𝗂ᥙm, ᥣ᥆ᥒ𝗀)*\n\n*⌗╏ρᥲꭇᥲρһꭇᥲ᥉ᥱ – إعـــادة صياغـــة*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} ρᥲꭇᥲρһꭇᥲ᥉ᥱ هــذا نــص معـــاد الصياغـــة*\n\n*⌗╏ᥱXPᥲᥒժ – توسيـــع الأفكـــار*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} ᥱXPᥲᥒժ فكـــرة مختصـــرة*\n\n*⌗╏𝗀ꭇᥲmmᥲꭇ – تصحيـــح لغـــوي*\n*⌗╏ᥱxᥲmρᥣᥱ : .${command} 𝗀ꭇᥲmmᥲꭇ انــا سعيـــده جــدا اليـــوم*\n\n*⌗╏كــل مــا عليـــك هــو تحديـــد m᥆ժᥙᥣᥱ (الوحـــدة) ثــم النـــص*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  let to = ''
  let customTone = ''

  if (module === 'TRANSLATE' || module === 'TONE' || module === 'REPLY') {
    const parts = inputText.split('|')
    to = parts[0]?.trim()
    inputText = parts.slice(1).join('|').trim() || inputText
    if (module === 'TONE' && to === 'Other') {
      customTone = parts[1]?.trim()
      inputText = parts.slice(2).join('|').trim() || inputText
    }
  }

  const modules = ['SUMMARIZE', 'PARAPHRASE', 'EXPAND', 'TONE', 'TRANSLATE', 'REPLY', 'GRAMMAR']
  const tones = ['Friendly', 'Romantic', 'Sarcastic', 'Humour', 'Social', 'Angry', 'Sad', 'Other']
  const replies = ['Short', 'Medium', 'Long']

  if (!modules.includes(module)) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*موديـــول غلــط، اختـــار واحـــد مــن دول*\n${modules.join(', ')}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  if (module === 'TONE' && (!to || (!tones.includes(to) && to !== 'Other'))) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏𝗍᥆ᥒᥱ غيــر صالـــح، اختـــر واحـــد مــن*\n${tones.join(', ')}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  if (module === 'TONE' && to === 'Other' && !customTone) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏عنــد اختيـــار ’᥆𝗍һᥱꭇ’ يجــب كتابـــة ᥴᥙ᥉𝗍᥆m 𝗍᥆ᥒᥱ مثــل*\n*⌗╏.${command} 𝗍᥆ᥒᥱ ᥆𝗍һᥱꭇ | ᥉һᥡ | هــذا نــص*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  if (module === 'TRANSLATE' && !to) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تحـــدد اللغـــة المطلوبـــة زى*\n*⌗╏.${command} 𝗍ꭇᥲᥒ᥉ᥣᥲ𝗍ᥱ ᥱᥒ𝗀ᥣ𝗂᥉һ | السلـــام عليكـــم*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  if (module === 'REPLY' && !replies.includes(to)) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اختـــار حجــم الـــرد مــن*\n${replies.join(', ')}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }

  m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏استنـــى لحظـــة...*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯")

  const _shorten = (input) => input.length >= 5 ? input.substring(0, 5) : 'O'.repeat(5 - input.length) + input
  const _hashString = (str) => createHash('sha256').update(str, 'utf8').digest('hex')

  try {
    const prefix = `${_shorten(inputText)}ZERO`
    const key = _hashString(prefix)
    const userId = `GALAXY_AI${randomUUID()}`
    const toValue = module === 'TONE' && to === 'Other' ? customTone : to

    const payload = {
      k: key,
      module,
      text: inputText,
      to: toValue,
      userId
    }

    const headers = {
      'user-agent': 'Postify/1.0.0',
      'content-type': 'application/json',
      'accept-language': 'en'
    }

    const { data } = await axios.post(
      'https://translapp.info/ai/g/ask',
      payload,
      { headers }
    )

    let reply = `*⌗╏m᥆ժᥱᥣ : ${module}*\n*⌗╏قبــل*\n${inputText}\n\n*⌗╏بعــد*\n${data.message}`
    m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${reply}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)

  } catch (error) {
    m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏خطــأ : ${error.response?.data?.message || error.message || 'خطأ مش معروف'}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
  }
}

handler.help = ['translapp']
handler.tags = ['ai']
handler.command = ['متعدد']
handler.limit = true
export default handler