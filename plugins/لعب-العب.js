// تخزين التحديات النشطة
let activeGames = {}; 
// حفظ عدد مرات الفوز لكل لاعب
let scores = {}; 

let handler = async (m, { conn, text, command }) => {
    if (command === "العب") {
        let [mentioned] = m.mentionedJid || []; // أخذ الشخص المميز

        if (!mentioned) return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اعمـــل منشـــن للشخـــص اللـــي عايـــز تتحـــدّاه!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯"); // التأكد من وجود شخص مميز

        let opponent = mentioned;

        // التحقق إذا كان هناك تحدي قيد اللعب
        if (activeGames[m.chat]) {
            return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*فيــه تحــدٍ شغـــال بالفعـــل!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }

        // تخزين التحدي في activeGames مع اللاعبين واختياراتهم
        activeGames[m.chat] = { player1: m.sender, player2: opponent, choices: {} };

        // إعلام اللاعبين ببدء التحدي
        conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*تحــدٍ جديـــد!*\n\n*⌗╏${m.sender.split('@')[0]} ᥴһᥲᥣᥣᥱᥒ𝗀ᥱժ ${opponent.split('@')[0]} !*\n*التعليمـــات اتبعتـــت فــي الخـــاص.*\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` });

        // إرسال التعليمات الخاصة بكل لاعب
        let message = `*حجــر ورقيــة مقــص!*\n\n*ابعــت اختيــارك هنــا في الخــاص*\n*⌗╏”حجــرة”*\n*⌗╏”ورقــة”*\n*⌗╏”مقــص”*\n\n*عندك 90 ثانيــة تختــار فيهم!*`;

        conn.sendMessage(m.sender, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` });
        conn.sendMessage(opponent, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${message}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` });

        // التحقق بعد 90 ثانية إذا لم يتم اختيار أحد اللاعبين
        setTimeout(() => {
            if (activeGames[m.chat] && Object.keys(activeGames[m.chat].choices).length < 2) {
                conn.sendMessage(m.chat, { text: "⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*الوقـــت خلــص! واحـــد مــن اللاعبـــة مختـــارش.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯" });
                delete activeGames[m.chat];
            }
        }, 90000); // 90 ثانية

    } else if (["حجرة", "ورقة", "مقص"].includes(command)) {
        // البحث عن التحدي باستخدام اللاعب بدلاً من المجموعات فقط
        let game = Object.values(activeGames).find(g => [g.player1, g.player2].includes(m.sender));

        if (!game) {
            return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ᥒ᥆ ᥲᥴ𝗍𝗂᥎ᥱ ᥴһᥲᥣᥣᥱᥒ𝗀ᥱ ꭇ𝗂𝗀һ𝗍 ᥒ᥆ᥕ! mᥲƙᥱ ᥉ᥙꭇᥱ ᥡ᥆ᥙ ᥉𝗍ᥲꭇ𝗍ᥱժ ᥲ ᥴһᥲᥣᥣᥱᥒ𝗀ᥱ ᥕ𝗂𝗍һ 𝗍һᥱ ᥴ᥆mmᥲᥒժ `العب`.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }

        if (![game.player1, game.player2].includes(m.sender)) {
            return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*انــت مــش مــن ضمــن التحـــدي ده!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }

        if (game.choices[m.sender]) {
            return m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اختـــارت خلـــاص!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }

        game.choices[m.sender] = command;

        if (Object.keys(game.choices).length === 2) {
            let { player1, player2, choices } = game;
            let choice1 = choices[player1];
            let choice2 = choices[player2];
            let winner;

            if (choice1 === choice2) {
                winner = " تعادل!";
            } else if ((choice1 === "حجرة" && choice2 === "مقص") ||
                       (choice1 === "ورقة" && choice2 === "حجرة") ||
                       (choice1 === "مقص" && choice2 === "ورقة")) {
                winner = ` *${player1.split('@')[0]} فاز!*`;
                scores[player1] = (scores[player1] || 0) + 1;
            } else {
                winner = ` *${player2.split('@')[0]} فاز!*`;
                scores[player2] = (scores[player2] || 0) + 1;
            }

            let resultMessage = `*نتيجـــة التحـــدي!*\n\n*⌗╏${player1.split('@')[0]} ᥴһ᥆᥉ᥱ : ${choice1}*\n*⌗╏${player2.split('@')[0]} ᥴһ᥆᥉ᥱ : ${choice2}*\n\n${winner}\n\n*النتايـــج*\n*⌗╏${player1.split('@')[0]}: ${scores[player1] || 0} ᥕ𝗂ᥒ𐑈*\n*⌗╏${player2.split('@')[0]}: ${scores[player2] || 0} ᥕ𝗂ᥒ𐑈*\n\n*تقـــدر تبـــدأ تحــدٍ جديـــد دلوقـــت!*`;

            conn.sendMessage(m.chat, { text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n${resultMessage}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯` });

            delete activeGames[m.chat];
        } else {
            m.reply("⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*اختيـــارك اتســـجّــل! استنـــى اللاعـــب التانـــي.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯");
        }
    }
};

handler.help = ['العب @المستخدم', 'حجرة', 'ورقة', 'مقص'];
handler.tags = ['game', 'section1'];
handler.command = ['العب', 'حجرة', 'ورقة', 'مقص'];

export default handler;