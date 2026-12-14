import 'node-fetch';

// قاعدة بيانات صغيرة لإحداثيات بعض الدول (تقدر تضيف أكثر)
const countries = {
  "مصر": { lat: 26.8206, lon: 30.8025 },
  "السعودية": { lat: 23.8859, lon: 45.0792 },
  "اليمن": { lat: 15.5527, lon: 48.5164 },
  "العراق": { lat: 33.2232, lon: 43.6793 },
  "الأردن": { lat: 30.5852, lon: 36.2384 },
  "الجزائر": { lat: 28.0339, lon: 1.6596 },
  "المغرب": { lat: 31.7917, lon: -7.0926 },
  "تونس": { lat: 33.8869, lon: 9.5375 },
  "ليبيا": { lat: 26.3351, lon: 17.2283 },
  "فلسطين": { lat: 31.9522, lon: 35.2332 },
  "سوريا": { lat: 34.8021, lon: 38.9968 },
  "تركيا": { lat: 38.9637, lon: 35.2433 },
  "فرنسا": { lat: 46.6034, lon: 1.8883 },
  "ألمانيا": { lat: 51.1657, lon: 10.4515 },
  "إيطاليا": { lat: 41.8719, lon: 12.5674 },
  "إسبانيا": { lat: 40.4637, lon: -3.7492 },
  "أمريكا": { lat: 37.0902, lon: -95.7129 },
  "البرازيل": { lat: -14.235, lon: -51.9253 },
  "اليابان": { lat: 36.2048, lon: 138.2529 }
};

// دالة حساب المسافة بين إحداثيين (قانون haversine)
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // نصف قطر الأرض بالكيلومتر
  const toRad = (deg) => deg * Math.PI / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distKm = R * c;
  return {
    km: distKm.toFixed(2),
    miles: (distKm * 0.621371).toFixed(2)
  };
}

const handler = async (m, { text, command }) => {
  let [c1, c2] = text.split(" ");
  if (!c1 || !c2) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*لـــازم تكتـــب اســم بلديـــن.*\n\n*⌗╏مثـــال*\n*⌗╏.${command} مصــر السعوديـــة*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }

  if (!countries[c1] || !countries[c2]) {
    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*واحـــد مــن البلـــد مــش موجـــود فــي قاعـــدة البيانـــات.*\n*⌗╏المتـــاح حاليـــاً : ${Object.keys(countries).join(", ")}*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
  }

  const { lat: lat1, lon: lon1 } = countries[c1];
  const { lat: lat2, lon: lon2 } = countries[c2];

  const result = haversine(lat1, lon1, lat2, lon2);

  await m.reply(
    `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏المسافـــة بيــن ${c1} و${c2}*\n\n*⌗╏بالكيلومتـــر : ${result.km} ƙm*\n*⌗╏بالميـــل : ${result.miles} ميــل*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
  );
};

handler.help = ['مسافة <دولة> <دولة>'];
handler.tags = ['tools'];
handler.command = /^مسافة$/i;

export default handler;