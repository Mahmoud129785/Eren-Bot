import fetch from 'node-fetch';

const gameDuration = 60000; // مدة اللعبة
const basePoints = 500; // عدد النقاط الأساسية
const maxQuestions = 15; // عدد الأسئلة في اللعبة
const maxHelps = 2; // عدد المساعدات المتاحة على مستوى اللعبة بالكامل
const maxHints = 1; // عدد التلميحات المتاحة
const maxResponses = 1; // عدد مساعدات الجمهور المتاحة
const maxReducedOptions = 1; // عدد مساعدات إزالة الخيارات المتاحة

; // نظام مستويات الصعوبة

export async function handler(m, { command, text, conn }) {
    let id = m.chat;

    conn.millionGame = conn.millionGame || {};

    let currentGame = conn.millionGame[id];

    // تحميل الأسئلة من Gist
    let src = await (await fetch('https://gist.githubusercontent.com/Dx-Tea/19102ea14b19d7ef685128e6186a277d/raw/867b4da16f68253f67ca184f77ce5295d1da4029/By-shanks')).json();

    if (!src || src.length === 0) {
        return conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*مفيـــش أسئلـــة متاحـــة دلوقـــت.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);
    }

    let shanks = 'https://qu.ax/Cnbf.jpg';
    ; // مثال: يمكنك تغيير هذا بناءً على اختيار اللاعب

    if (currentGame) {
        if (!text) {
            return conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏هنـــاك لعبـــة قيــد التشغيـــل. المستـــوى الحالـــي: ${currentGame[4]}, المساعـــدات المتبقيـــة: ${currentGame[5]}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
        } else if (text === currentGame[1].response) {
            m.react('');
            let currentLevel = currentGame[4];
            let points = basePoints * currentLevel;

            // نظام مكافأة السرعة
            let timeTaken = gameDuration - (Date.now() - currentGame[2].startTime);
            let speedBonus = Math.max(0, Math.floor((timeTaken / 1000) * 50)); // مكافأة السرعة
            let totalPoints = points + speedBonus;

            global.db.data.users[m.sender].exp += totalPoints;

            conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏مبـــروك! لقــد ربحـــت ${totalPoints} نقطـــة (بمــا فــي ذلــك ${speedBonus} مكافـــأة السرعـــة)! المستـــوى الحالـــي: ${currentLevel}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, null, [[`↬ السؤال التالي`, `.المليون`]], null, null);

            // التأكد من مستوى التقدم
            if (currentLevel === 5 || currentLevel === 10) {
                conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏مبـــروك! لقــد وصلـــت إلــى المستـــوى ${currentLevel} وحصلـــت علــى مكافـــأة إضافيـــة!*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
                global.db.data.users[m.sender].exp += 1000; // إضافة مكافأة 1000 نقطة
            }

            clearTimeout(currentGame[3]);
            currentLevel++;

            if (currentLevel > maxQuestions) {
                conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n> *⌗╏مبـــروك! لقــد ربحـــت الملــيون!*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);
                delete conn.millionGame[id];
            } else {
                startNewQuestion(conn, m, id, currentLevel, src);
            }

        } else if (text === 'قائمة المساعدات' && currentGame[5] > 0) {
            m.react('');
            
            let message = `
*قايمـــة الوسائـــل المساعـــدة*
*الوسائـــل المساعـــدة الباقيـــة*
*${currentGame[5]}*
*التلميحـــات الباقيـــة*
*${currentGame[6]}*
*تصويـــت الجمهـــور الباقـــي*
*${currentGame[7]}*
*حــذف اختياريـــن الباقـــي*
*${currentGame[8]}*
            `;

            await conn.sendButton(m.chat, message, null, shanks, [
                [`مساعدة `, `.المليون مساعدة`],
                [`تلميح `, `.المليون تلميح`],
                [`مساعدة الجمهور `, `.المليون جواب`],
                [`انسحاب ‍️`, `.المليون انسحب`],
                [`قم بازالة اختيارين`, `.المليون إزالة اختيارين`]
            ], null, null);
        } else if (text === 'مساعدة' && currentGame[5] > 0) {
            m.react('');
            let help = getHalfAnswer(currentGame[1].response);
            conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏تلميـــح: نــص الإجابـــة الصـــح هــي: ${help}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            currentGame[5]--;

        } else if (text === 'إزالة اختيارين' && currentGame[8] > 0) {
            m.react('');
            
            let reducedOptions = removeTwoIncorrectOptions(currentGame[1].response, currentGame[1].options);
            
            // إرسال الخيارات المتبقية فقط
            conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏اتشـــال اختياريـــن. الاختيـــارات الباقيـــة: ${reducedOptions.join(' or ')}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, shanks, [
                [`${reducedOptions[0]}`, `.المليون ${reducedOptions[0]}`],
                [`${reducedOptions[1]}`, `.المليون ${reducedOptions[1]}`]
            ], null, null);
            
            currentGame[8]--; // تقليل عدد المساعدات المتبقية
        } else if (text === 'إزالة اختيارين' && currentGame[8] <= 0) {
            conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*استخدمـــت كــل وسائـــل حــذف الاختياريـــن.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);

        } else if (text === 'تلميح' && currentGame[6] > 0) {
            m.react('');
            let hint = getHint(currentGame[1].hint);
            conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏التلميـــح: ${hint}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            currentGame[6]--;

        } else if (text === 'تلميح' && currentGame[6] <= 0) {
            conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*استخدمـــت كــل التلميحـــات المتاحـــة.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);

        } else if (text === 'جواب' && currentGame[7] > 0) {
            m.react('');
            let response = getAudienceHelp(currentGame[1].response);
            conn.reply(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏الجمهـــور شايـــف إن الإجابـــة الصـــح هــي: ${response}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, m);
            currentGame[7]--;

        } else if (text === 'جواب' && currentGame[7] <= 0) {
            conn.reply(m.chat, '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*استخدمـــت كــل وسائـــل الجمهـــور المتاحـــة.*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯', m);

        } else if (text === 'انسحب') {
            clearTimeout(currentGame[3]);
            conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏انسحبـــت بنجـــاح. الإجابـــة الصـــح كانـــت: ${currentGame[1].response}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, null, [[`↬ لعبة جديدة`, `.المليون`]], null, null);
            delete conn.millionGame[id];

      } else if (text === 'الصدارة' && currentGame[5] > 0) {
            m.react('');
            
            const top = Object.entries(global.db.data.users || {})
                .map(([jid, u]) => ({ jid, name: u?.name, exp: Number(u?.exp) || 0 }))
                .sort((a, b) => b.exp - a.exp).slice(0, 10);
            let message = `*المتصــدرون المتاحــون*\n` + top.map((u, i) => `*⌗╏${i + 1}. ${u.name || u.jid.split('@')[0]} - ${u.exp} نقـــاط*`).join('\n');

            await conn.sendButton(m.chat, message, null, shanks, [
                [`مساعدة `, `.المليون مساعدة`],
                [`تلميح `, `.المليون تلميح`],
                [`مساعدة الجمهور `, `.المليون جواب`],
                [`انسحاب ‍️`, `.المليون انسحب`],
                [`قم بازالة اختيارين`, `.المليون إزالة اختيارين`]
            ], null, null);

        } else {
            clearTimeout(currentGame[3]);
            m.react('');
            conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏إجابـــة غلــط. الإجابـــة الصـــح كانـــت: ${currentGame[1].response}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, null, [[`↬ لعبة جديدة`, `.المليون`]], null, null);
            delete conn.millionGame[id];
        }

    } else {
        if (!text) {
            let currentLevel = 1;
            startNewQuestion(conn, m, id, currentLevel, src);
        } else {
            m.react('');
            conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*لعبـــة جديـــدة بـــدأت.*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, null, [[`↬ السؤال`, `.المليون`]], null, null);
        }
    }
}

// دالة بدء السؤال الجديد
async function startNewQuestion(conn, m, id, level, src) {
    let question = src[Math.floor(Math.random() * src.length)];
    
    // إذا كان هناك سؤال مفاجئ، اختياره
    if (Math.random() < 0.1) { // مثال: 10% احتمال الحصول على سؤال مفاجئ
        question = await getSurpriseQuestion(src);
    }

    let options = [...question.options];
    while (options.length < 4) {
        let randomOption = src[Math.floor(Math.random() * src.length)].response;
        if (!options.includes(randomOption)) {
            options.push(randomOption);
        }
    }

    options = options.sort(() => Math.random() - 0.5);

    let remainingHelps = conn.millionGame[id] ? conn.millionGame[id][5] : maxHelps;
    let remainingHints = conn.millionGame[id] ? conn.millionGame[id][6] : maxHints;
    let remainingResponses = conn.millionGame[id] ? conn.millionGame[id][7] : maxResponses;
    let remainingReducedOptions = conn.millionGame[id] ? conn.millionGame[id][8] : maxReducedOptions;

    conn.millionGame[id] = [m, question, { startTime: Date.now() }, setTimeout(() => {
        delete conn.millionGame[id];
        conn.sendButton(m.chat, `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
> *⌗╏وقــت اللعبـــة خلــص. الإجابـــة كانـــت: ${question.response}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`, null, null, [[`↬ لعبة جديدة`, `.المليون`]], null, null);
    }, gameDuration), level, remainingHelps, remainingHints, remainingResponses, remainingReducedOptions];

    let message = `
*خــمّــن الإجابـــة الصـــح*
> *⌗╏السؤـــال: ${question.question}*
> *⌗╏وقــت الإجابـــة: ${(gameDuration / 1000).toFixed(2)} ثانيـــة*
> *⌗╏الجائـــزة: ${ᑲᥲ᥉ᥱρ᥆𝗂ᥒ𝗍𐑈 * level} نقطـــة*
*عشـــان تنسحـــب دوس علــى زر الانسحـــاب*
*تقـــدر تطلـــب وسيلـــة مساعـــدة واحـــدة لكــل مستـــوى بــزر المساعـــدة*
`;

    let shanks1 = 'https://qu.ax/Cnbf.jpg';

    await conn.sendButton(m.chat, message, '> ◜Yugi↵◞ ᴮᴼᵀ', shanks1, [
        [`①: ${options[0]}`, `.المليون ${options[0]}`],
        [`②: ${options[1]}`, `.المليون ${options[1]}`],
        [`③: ${options[2]}`, `.المليون ${options[2]}`],
        [`④: ${options[3]}`, `.المليون ${options[3]}`],
        [`قائمة المساعدات`, `.المليون قائمة المساعدات`]
    ], null, null);
}

// دالة الحصول على السؤال المفاجئ
async function getSurpriseQuestion(src) {
    // يمكنك استبدال هذا الرابط برابط Gist أو API خاص بأسئلة مفاجئة
    let surpriseSrc = await (await fetch('https://gist.githubusercontent.com/Dx-Tea/19102ea14b19d7ef685128e6186a277d/raw/867b4da16f68253f67ca184f77ce5295d1da4029/Surprise-Questions')).json();
    return surpriseSrc[Math.floor(Math.random() * surpriseSrc.length)];
}

// دالة للحصول على التلميح
function getHint(hint) {
    return hint ? hint : 'مفيــش تلميــح للســؤال ده.';
}

// دالة للحصول على إجابة الجمهور
function getAudienceHelp(response) {
    return response ? response : 'مفيــش إجابــة مــن الجمهــور.';
}

// دالة للحصول على نصف الإجابة
function getHalfAnswer(answer) {
    let halfLength = Math.ceil(answer.length / 2);
    return answer.substring(0, halfLength) + "...";
}

// دالة لإزالة خيارين غير صحيحين
function removeTwoIncorrectOptions(correctAnswer, options) {
    // تصفية الخيارات لإبقاء الخيارات غير الصحيحة فقط
    let incorrectOptions = options.filter(option => option !== correctAnswer);

    // خلط الخيارات غير الصحيحة واختيار اثنين منها للإزالة
    incorrectOptions = incorrectOptions.sort(() => Math.random() - 0.5).slice(0, 2);

    // إنشاء قائمة جديدة تحتوي على الإجابة الصحيحة والخيارين الآخرين المتبقيين
    let newOptions = options.filter(option => !incorrectOptions.includes(option));

    return newOptions;
}

// دالة للحصول على لائحة الصدارة
;

handler.help = ['المليون'];
handler.tags = ['العاب'];
handler.command = /^المليون$/i;

export default handler;
