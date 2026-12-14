// إضافة بواسطة instagram.com/johan
// السكربت بواسطة Johan Vexel
import axios from "axios"
import FormData from "form-data"

class KobaltGen {
  constructor() {
    this.url = "https://msgboxgen.kobalt.dev/submit/"
    this.defaultHeaders = {
      "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Mobile Safari/537.36",
      Referer: "https://msgboxgen.kobalt.dev/",
      Origin: "https://msgboxgen.kobalt.dev",
      Priority: "u=0, i"
    }
  }

  // تسجيل الأحداث في الكونسول
  log(msg) {
    console.log(`[Kobalt] ${new Date().toLocaleTimeString()} > ${msg}`)
  }

  // توليد صورة نافذة MessageBox
  async generate({ message, ...rest }) {
    this.log("ببــدأ أعمــل الموديــل...")
    try {
      const form = new FormData()

      const msg = message || "Save changes to 'untitled'?"
      const title = rest?.title || "Message"
      const btns = rest?.buttons || "Yes;No;Cancel"

      form.append("title", title) // عنوان النافذة
      form.append("الرسالة", msg) // نص الرسالة
      form.append("buttons", btns) // الأزرار
      form.append("icon", rest?.icon || "")
      form.append("font", rest?.font || "tahoma")
      form.append("width", rest?.width ? String(rest.width) : "300")
      form.append("windowBackgroundColor", rest?.winColor || "#c0c0c0")
      form.append("titleBarStartColor", rest?.barStart || "#000080")
      form.append("titleBarEndColor", rest?.barEnd || "#1084d0")
      form.append("titleBarTextColor", rest?.barText || "#ffffff")
      form.append("buttonTextColor", rest?.btnText || "#000000")
      form.append("buttonBackgroundColor", rest?.btnBg || "#c0c0c0")
      form.append("submit", "Generate")

      this.log(`تم إعداد البيانات: "${title}" -> "${msg}"`)

      const headers = { ...this.defaultHeaders, ...form.getHeaders() }
      this.log("ببعــت الطلــب...")

      const response = await axios.post(this.url, form, {
        headers,
        responseType: "arraybuffer"
      })

      const buffer = response?.data
      return buffer instanceof Buffer ? buffer : Buffer.from([])
    } catch (err) {
      const status = err?.response?.status ? `[${err.response.status}]` : ""
      this.log(`خطأ ${status}: ${err?.message || "ᥙᥒƙᥒ᥆ᥕᥒ ᥱꭇꭇ᥆ꭇ"}`)
      return Buffer.from([])
    }
  }
}

// =========================
// معالج أمر واتساب
// =========================

let handler = async (m, { conn, args }) => {
  if (!args[0]) {
    return conn.reply(
      m.chat,
      `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏يرجـــى كتابـــة نــص لإنشـــاء صـــورة نافـــذة ᥕ𝗂ᥒժ᥆ᥕ𐑈 mᥱ᥉᥉ᥲ𝗀ᥱᑲ᥆x.*\n\n*⌗╏مثـــال*\n> *⌗╏.m᥉𝗀ᑲ᥆x مرحـــبًا، هــذه رسالـــة تجريبيـــة*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
      m
    )
  }

  let message = args.join(" ")

  const api = new KobaltGen()

  try {
    const result = await api.generate({ message })

    if (!result || result.length === 0) {
      return conn.reply(m.chat, "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فشــل عمــل الصـــورة*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯", m)
    }

    await conn.sendMessage(
      m.chat,
      { image: result, caption: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏هــذه نافـــذة mᥱ᥉᥉ᥲ𝗀ᥱᑲ᥆x التـــي تــم إنشاؤهـــا.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯" },
      { quoted: m }
    )
  } catch (e) {
    await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏خطــأ : ${e.message}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m)
  }
}

handler.help = ['msgbox']
handler.tags = ['tools']
handler.command = ['نص_كمبيوتر', 'winmsg']
handler.limit = true

export default handler