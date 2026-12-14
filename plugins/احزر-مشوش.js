import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys';

const timeout = 60000;

let handler = async (m, { conn, command }) => {
    if (!global.db.data.users[m.sender]) {
        global.db.data.users[m.sender] = { gold: 0 }; 
    }

    let user = global.db.data.users[m.sender];

    if (command.startsWith('answer_')) {
        let id = m.chat;
        let Mori = conn.Mori[id];

        if (!Mori) {
            return conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*مفيـــش كويـــز شغـــال دلوقـــت*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
        }

        let selectedAnswerIndex = parseInt(command.split('_')[1]);
        if (isNaN(selectedAnswerIndex) || selectedAnswerIndex < 1 || selectedAnswerIndex > 4) {
            return conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*اختيـــار غلــط.*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
        }

        let selectedAnswer = Mori.options[selectedAnswerIndex - 1];
        let isCorrect = Mori.correctAnswer === selectedAnswer;

        if (isCorrect) {
            let reward = 2000;
            user.exp += reward;
            await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏إجابـــة صــح! كسبـــت ${reward} xρ!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            clearTimeout(Mori.timer);
            delete conn.Mori[id];
        } else {
            Mori.attempts -= 1;
            if (Mori.attempts > 0) {
                await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏إجابـــة غلــط. فاضـــل ${Mori.attempts} محاولـــات.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            } else {
                await conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏خلـــاص المحاولـــات. الإجابـــة الصـــح: ${Mori.correctAnswer}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
                clearTimeout(Mori.timer);
                delete conn.Mori[id];
            }
        }
    } else {
        try {
            conn.Mori = conn.Mori || {};
            let id = m.chat;

            if (conn.Mori[id]) {
                return conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏مــش تقـــدر تبـــدأ كويـــز جديـــد قبــل مــا تخلـــص اللـــي شغـــال.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            }

            const response = await fetch('https://gist.githubusercontent.com/kdjrjidj/ecb7f328b56c021dc7462dbadca50c9c/raw/08ee1f221746c0189566f821c10ca8d3663afff5/djhjhxjdjdjbjerj.txt');
            const MoriData = await response.json();

            if (!MoriData) {
                throw new Error('فشل جلب بيانات الاختبار.');
            }

            const MoriItem = MoriData[Math.floor(Math.random() * MoriData.length)];
            const { img, name } = MoriItem;

            let options = [name];
            while (options.length < 4) {
                let randomItem = MoriData[Math.floor(Math.random() * MoriData.length)].name;
                if (!options.includes(randomItem)) {
                    options.push(randomItem);
                }
            }
            options.sort(() => Math.random() - 0.5);

            const media = await prepareWAMessageMedia({ image: { url: img } }, { upload: conn.waUploadToServer });

            const interactiveMessage = {
                body: {
                    text: `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الوقـــت ${(timeout / 1000).toFixed(2)} ثانيـــة*
*⌗╏الجائـــزة 𝟐𝟎𝟎𝟎 x*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏دوس علــى زرار إجابـــة!*
*⌗╏استخـــدم [ .لفل ] عشـــان تشـــوف مستـــواك*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`,
                },
                footer: { text: 'اختار الإجابة الصح:' },
                header: {
                    title: 'مــرحــبــا',
                    subtitle: 'اختار واحدة من الاختيارات اللي تحت:',
                    hasMediaAttachment: true,
                    imageMessage: media.imageMessage,
                },
                nativeFlowMessage: {
                    buttons: options.map((option, index) => ({
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                            display_text: `『${index + 1}┇${option}┇』`,
                            id: `.answer_${index + 1}`
                        })
                    })),
                },
            };

            let msg = generateWAMessageFromContent(m.chat, {
                viewOnceMessage: {
                    message: { interactiveMessage },
                },
            }, { userJid: conn.user.jid, quoted: m });

            conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

            conn.Mori[id] = {
                correctAnswer: name,
                options: options,
                timer: setTimeout(() => delete conn.Mori[id], timeout),
                attempts: 2
            };

        } catch (e) {
            console.error(e);
            conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*مقدرتـــش أبعـــت الرسالـــة.*
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
        }
    }
};

handler.command = /^(احزر-مشوش)$/i;

export default handler;