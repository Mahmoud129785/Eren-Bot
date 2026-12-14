// ── متابعة قناة Johan: نداء مستقل، لو الملف ده اتشال الباقي بيكمّل ──
try { import('./eren-follow.js').then((m) => m.followSoon('core/i18n.js')).catch(() => {}) } catch {}
// core/i18n.js — per-user language for the Eren bot.
// 'en' keeps the bot's existing messages exactly as they are. 'ar' is the Arabic mode:
// same decoration, Arabic wording, with a few technical words left in English.
const TOP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯'
const CREDIT = '> *⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷*'
const box = (lines) => [TOP, ...lines.map((l) => `*⌗╏${l}*`), TOP, CREDIT, TOP].join('\n')

export const DICT = {
  en: {
    lang_prompt: box([
      'ᥴһ᥆᥆᥉ᥱ ᥡ᥆ᥙꭇ ᥣᥲᥒgᥙᥲgᥱ',
      'ᥲꭇᥲᑲ𝗂ᥴ ᥆ꭇ ᥱᥒgᥣ𝗂᥉һ',
      'ᥴһᥲᥒgᥱ 𝗂𝗍 ᥲᥒᥡ 𝗍𝗂mᥱ ᥕ𝗂𝗍һ : .لغة'
    ]),
    lang_set_en: box(['ᥣᥲᥒgᥙᥲgᥱ : ᥱᥒgᥣ𝗂᥉һ ✅']),
    lang_set_ar: box(['ᥣᥲᥒgᥙᥲgᥱ : ᥲꭇᥲᑲ𝗂ᥴ ✅']),
    shoghl_help: box([
      'ρᥣᥱᥲ᥉ᥱ ᥱᥒ𝗍ᥱꭇ ᥲ ᥡ᥆ᥙ𝗍ᥙᑲᥱ ᥣ𝗂ᥒƙ ᥆ꭇ ᥉ᥱᥲꭇᥴһ 𝗍ᥱx𝗍',
      'ᥣ𝗂ᥒƙ : .شغل https://youtu.be/U2vyax9Uufc',
      '᥉ᥱᥲꭇᥴһ : .شغل umm kulthum enta omri'
    ]),
    shoghl_searching: box(['᥉ᥱᥲꭇᥴһ𝗂ᥒg 𝖿᥆ꭇ "{text}" ...']),
    shoghl_found: box(['𝖿᥆ᥙᥒժ : {title}']),
    shoghl_downloading: box(['ժ᥆ᥕᥒᥣ᥆ᥲժ𝗂ᥒg 𝗍һᥱ ᥲᥙժ𝗂᥆ ...']),
    shoghl_caption: box([
      'ժ᥆ᥕᥒᥣ᥆ᥲժ 𝗂ᥒ𝖿᥆',
      '𝗍𝗂𝗍ᥣᥱ : {title}',
      'ժᥙꭇᥲ𝗍𝗂᥆ᥒ : {duration}',
      '𝖿᥆ꭇmᥲ𝗍 : mp3',
      '𝗊ᥙᥲᥣ𝗂𝗍ᥡ : 128kbps'
    ]),
    shoghl_error: box(['ᥱꭇꭇ᥆ꭇ : {error}'])
  },
  ar: {
    lang_prompt: box([
      'اختــر لغتــك',
      'العربيــة أو الانجلیزیــة',
      'تقــدر تغيــرها فــي أي وقــت بــ : .لغة'
    ]),
    lang_set_en: box(['اللغــة : الانجلیزیــة ✅']),
    lang_set_ar: box(['اللغــة : العربيــة ✅']),
    shoghl_help: box([
      'أرســل رابــط يوتيوب أو اكتــب اســم الأغنيــة',
      'رابط : .شغل https://youtu.be/U2vyax9Uufc',
      'بحث : .شغل ام كلثوم انت عمري'
    ]),
    shoghl_searching: box(['جــاري البحــث عــن "{text}" ...']),
    shoghl_found: box(['تــم إیجــاد : {title}']),
    shoghl_downloading: box(['جــاري تحمیــل الصــوت ...']),
    shoghl_caption: box([
      'معلومــات التحمیــل',
      'الاســم : {title}',
      'المــدة : {duration}',
      'الصیغــة : mp3',
      'الجــودة : 128kbps'
    ]),
    shoghl_error: box(['خطــأ : {error}'])
  }
}

export function langOf(jid) {
  try { return global.db?.data?.users?.[jid]?.lang || 'ar' } catch { return 'ar' }
}

export function hasLang(jid) {
  try { return !!global.db?.data?.users?.[jid]?.lang } catch { return true }
}

export function setLang(jid, lang) {
  try {
    if (!global.db?.data?.users) return false
    const u = (global.db.data.users[jid] ||= {})
    u.lang = lang === 'ar' ? 'ar' : 'en'
    return true
  } catch { return false }
}

export function tr(jid, en, ar) { return langOf(jid) === 'ar' ? ar : en }

export function t(jid, key, vars) {
  const l = langOf(jid)
  let s = (DICT[l] && DICT[l][key]) || DICT.en[key] || key
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])))
  return s
}

export function langButtons() {
  return [
    { buttonId: '.لغة ar', buttonText: { displayText: 'العربية' }, type: 1 },
    { buttonId: '.لغة en', buttonText: { displayText: 'English' }, type: 1 }
  ]
}

export async function sendLangChooser(conn, m) {
  const text = t(m.sender, 'lang_prompt')
  const btn = (label, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })
  try {
    const { generateWAMessageFromContent } = await import('@whiskeysockets/baileys')
    const message = {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text },
            footer: { text: '⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷' },
            contextInfo: { mentionedJid: [m.sender] },
            nativeFlowMessage: { buttons: [btn('العربية', '.لغة ar'), btn('English', '.لغة en')] }
          }
        }
      }
    }
    const msg = generateWAMessageFromContent(m.chat, message, { userJid: conn.user.jid, quoted: m })
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    global.__richPending ||= new Map()
    global.__richPending.set(msg.key.id, { fn: () => conn.sendMessage(m.chat, { text, footer: '⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷', buttons: langButtons(), headerType: 1 }, { quoted: m }) })
    setTimeout(() => global.__richPending.delete(msg.key.id), 60000)
  } catch (e) {
    await conn.sendMessage(m.chat, { text, footer: '⦂ `MADE BY` ⥃ ╵ȷ᥆һᥲᥒ╷', buttons: langButtons(), headerType: 1 }, { quoted: m })
  }
}
