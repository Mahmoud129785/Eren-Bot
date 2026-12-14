import axios from "axios"

const apiKey = '060a6bcfa19809c2cd4d97a212b19273'

// قائمة الدول والمدن (مثال مبسط)
const countries = {
  "Egypt": ["Cairo", "Alexandria", "Giza", "Luxor", "Aswan"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Dammam", "Mecca", "Medina"],
  "UAE": ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
  "Kuwait": ["Kuwait City", "Hawalli", "Salmiya"],
  "Qatar": ["Doha", "Al Wakrah", "Al Rayyan"],
  "Iraq": ["Baghdad", "Basra", "Mosul", "Erbil"],
  "Morocco": ["Rabat", "Casablanca", "Marrakesh", "Tangier"],
  "Algeria": ["Algiers", "Oran", "Constantine", "Annaba"],
  "Turkey": ["Istanbul", "Ankara", "Izmir", "Bursa"],
  "France": ["Paris", "Marseille", "Lyon", "Nice"]
}

let handler = async (m, { conn, args, command }) => {
  try {
    // الحالة 1: المستخدم كتب "الطقس" فقط → عرض الدول
    if (!args[0]) {
      let buttons = Object.keys(countries).map(country => ({
        buttonId: `${command} ${country}`,
        buttonText: { displayText: country },
        type: 1
      }))

      await conn.sendMessage(m.chat, {
        text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏اختـــار البلـــد*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯",
        footer: "بــقوة Criss Weather",
        buttons,
        headerType: 1
      }, { quoted: m })
      return
    }

    // الحالة 2: المستخدم اختار دولة → عرض المدن
    if (args.length === 1 && countries[args[0]]) {
      let selectedCountry = args[0]
      let buttons = countries[selectedCountry].map(city => ({
        buttonId: `${command} ${selectedCountry} ${city}`,
        buttonText: { displayText: city },
        type: 1
      }))

      await conn.sendMessage(m.chat, {
        text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏اختـــار مدينـــة فــي ${selectedCountry}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
        footer: "بــقوة Criss Weather",
        buttons,
        headerType: 1
      }, { quoted: m })
      return
    }

    // الحالة 3: المستخدم اختار دولة + مدينة → جلب الطقس
    if (args.length >= 2) {
      const country = args[0]
      const city = args.slice(1).join(" ")

      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?q=${city},${country}&units=metric&appid=${apiKey}&lang=ar`
      )

      const res = response.data
      const name = res.name
      const countryCode = res.sys.country
      const weatherDescription = res.weather[0].description
      const temperature = res.main.temp
      const minTemperature = res.main.temp_min + "°C"
      const maxTemperature = res.main.temp_max + "°C"
      const humidity = res.main.humidity + "%"
      const windSpeed = res.wind.speed + "ƙm/һ"

      let funnyMessage = ""
      if (temperature >= 40) funnyMessage = "الجــو جهنّــم، متخــرجش!"
      else if (temperature >= 30) funnyMessage = "الجــو حــر، اشــرب ميــة!"
      else if (temperature >= 20) funnyMessage = "الجــو معتــدل وحلــو."
      else if (temperature >= 10) funnyMessage = "الجــو بــارد شويــة."
      else if (temperature >= 0) funnyMessage = "الجــو بــارد أوي!"
      else funnyMessage = " تجمدت؟"

      const weatherMessage = ` *حالـــة الطقس فــي *${name} (${countryCode})*:*\n`
        + `- الوصف: ${weatherDescription}\n`
        + `- ️ الحـــرارة: ${temperature}°C\n`
        + `- ⬇️ أدنـــى: ${minTemperature}\n`
        + `- ⬆️ أعلـــى: ${maxTemperature}\n`
        + `-  الرطوبـــة: ${humidity}\n`
        + `- ️ الرياح: ${windSpeed}\n\n`
        + ` ${funnyMessage}`

      await m.reply(weatherMessage)
    }

  } catch (error) {
    console.error(" Weather Error:", error.message)
    m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*معرفتـــش ألاقـــي بيانـــات الطقــس للمدينـــة دي.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯")
  }
}

handler.command = /^(الطقس|clima)$/i
export default handler