const itemMapping = {
    money: '🪽 نــقــود',
    exp: '🪽 الــخــبــرة',
    trash: '🪽 قــمــامــة',
    potion: '🪽 جــرعــة',
    diamond: '🪽 الــمــاس',
    wood: '🪽 خــشــب',
    rock: '🪽 حــجــر',
    string: '🪽 خــيــط',
    emerald: '🪽 زمــــرد',
    gold: '🪽 فــضــة',
    iron: '🪽 حــديــد',
    pet: '🪽 حــيــوان',
    petFood: '🪽 لــحــم',
    credit: '🪽 ذهــــب',
    uncommon: '🪽 شـائـع',
    common: '🪽 نـادر',
    legendary: '🪽 اسـطـوري',
    mythic: '🪽 خـرافـي',
};

function getArabicItemName(item) {
    return itemMapping[item] || item;
}

const rewards = {
    uncommon: {
        money: 1501,
        exp: 4001,
        credit: 100,
        trash: 351,
        potion: [0, 1, 0, 0, 0, 0, 0],
        diamond: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        common: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        uncommon: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        wood: [0, 1, 0, 0, 0, 0],
        rock: [0, 1, 0, 0, 0, 0],
        string: [0, 1, 0, 0, 0, 0]
    },
    common: {
        money: 2001,
        exp: 5001,
        credit: 200,
        trash: 501,
        potion: [0, 1, 0, 1, 0, 0, 0, 0, 0],
        common: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        legendary: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        uncommon: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    legendary: {
        money: 1501,
        exp: 7000,
        credit: 350,
        trash: 901,
        potion: [0, 1, 0, 0, 0, 0],
        emerald: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        diamond: [0, 1, 0, 0, 0, 0, 0, 0, 0],
        gold: [0, 1, 0, 0, 0, 0, 0, 0],
        iron: [0, 1, 0, 0, 0, 0, 0],
        common: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        uncommon: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        legendary: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        mythic: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        pet: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        wood: [0, 1, 0, 0, 0],
        rock: [0, 1, 0, 0, 0],
        string: [0, 1, 0, 0, 0]
    },
    mythic: {
        money: 4000,
        exp: 8000,
        credit: 500,
        trash: 1400,
        potion: [0, 1, 0, 0, 0],
        emerald: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        diamond: [0, 1, 0, 0, 0, 0, 0, 0, 0],
        gold: [0, 1, 0, 0, 0, 0, 0, 0],
        iron: [0, 1, 0, 0, 0, 0, 0],
        common: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        uncommon: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        legendary: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        mythic: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        pet: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        wood: [0, 1, 0, 0],
        rock: [0, 1, 0, 0],
        string: [0, 1, 0, 0]
    },
};

// إضافة دالة getRandom للكائنات
Object.defineProperty(Object.prototype, 'getRandom', {
    value: function() {
        if (Array.isArray(this)) {
            return this[Math.floor(Math.random() * this.length)];
        }
        return this;
    },
    enumerable: false
});

let handler = async (m, { command, args, usedPrefix }) => {
    let more = String.fromCharCode(8206);
    let done = '🪽';
    await m.react(done);
    
    let user = global.db.data.users[m.sender];
    
    // ===== التهيئة الأساسية (هذا هو حل مشكلة null) =====
    if (!user) {
        user = {}
        global.db.data.users[m.sender] = user
    }
    
    // تهيئة الصناديق بقيمة 0 إذا كانت undefined
    if (user.uncommon === undefined) user.uncommon = 0
    if (user.common === undefined) user.common = 0
    if (user.legendary === undefined) user.legendary = 0
    if (user.mythic === undefined) user.mythic = 0
    // ===================================================
    
    let listCrate = {
        uncommon: user.uncommon,
        common: user.common,
        legendary: user.legendary,
        mythic: user.mythic
    }
    
    let type = (args[0] || '').toLowerCase();
    
    // معالجة الأسماء العربية
    if (type === 'شائع') type = 'uncommon'
    if (type === 'نادر') type = 'common'
    if (type === 'اسطوري') type = 'legendary'
    if (type === 'خرافي') type = 'mythic'
    
    let info = `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ أنـا اسـمـي 🪽 ᥱꭇᥱᥒ 𝐁𝐎𝐓 🪽*
*⌗╏ انـا خـادم الـسـيـد ᥱꭇᥱᥒ*
*⌗╏ قـبـل كـل امـر ضـع 🪽 . 🪽*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 اسـتـخـدم الـتـنـسـيـق*
*⌗╏ 🪽 ${usedPrefix}${command} [الـصـنـدوق] [الـعـدد]*
> *🪽 مـثـال: ${usedPrefix}${command} اسـطـوري 10*
*⌗╏ 🪽 قـائـمـة الـصـنـاديـق*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*┇〉🪽‣ صـنـدوق شـائـع | ${user.uncommon}*
*┇〉🪽‣ صـنـدوق نـادر | ${user.common}*
*┇〉🪽‣ صـنـدوق اسـطـوري | ${user.legendary}*
*┇〉🪽‣ صـنـدوق خـرافـي | ${user.mythic}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`.trim();

    let count = Math.floor(isNumber(args[1]) ? Math.min(Math.max(parseInt(args[1]), 1), Number.MAX_SAFE_INTEGER) : 1) * 1;

    if (!(type in listCrate)) return m.reply(info);
    if (user[type] < count) return m.reply(`
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 الـصـنـاديـق الـلـي لـديـك لا تـكـفـي*
*⌗╏ 🪽 تـمـلـك ${user[type]} صـنـدوق ${type}*
*⌗╏ 🪽 اكـتـب .شـراء ${type} ${count - user[type]} لـلـشـراء*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`.trim());

    let crateReward = {};
    let rewardData = rewards[type];
    
    for (let i = 0; i < count; i++) {
        for (let [reward, value] of Object.entries(rewardData)) {
            if (reward in user) {
                let total = Array.isArray(value) ? value[Math.floor(Math.random() * value.length)] : value;
                if (total > 0) {
                    user[reward] = (user[reward] || 0) + total;
                    crateReward[reward] = (crateReward[reward] || 0) + total;
                }
            }
        }
    }

    user[type] -= count;
    
    let rewardMessage = `*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 لـقـد فـتـحـت ${count} صـنـدوق ${type}*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*`;
    
    for (let [reward, total] of Object.entries(crateReward)) {
        if (total > 0 && reward !== 'diamond' && reward !== 'mythic' && reward !== 'pet' && reward !== 'legendary' && reward !== 'emerald') {
            rewardMessage += `\n*⌗╏ ${getArabicItemName(reward)}: ${total}*`;
        }
    }
    
    rewardMessage += `\n*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`;
    
    m.reply(rewardMessage);

    let diamond = crateReward.diamond;
    let mythic = crateReward.mythic;
    let pet = crateReward.pet;
    let legendary = crateReward.legendary;
    let emerald = crateReward.emerald;
    
    if (mythic || diamond) {
        m.reply(`*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 تـهـانـيـنـا، لـقـد حـصـلـت عـلـى عـنـصـر نـادر*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
${diamond ? `*⌗╏ 🪽 ${diamond} ${getArabicItemName('diamond')}*` : ''}${diamond && mythic ? '\n' : ''}${mythic ? `*⌗╏ 🪽 ${mythic} ${getArabicItemName('mythic')}*` : ''}
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
    }

    if (pet || legendary || emerald) {
        m.reply(`*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
*⌗╏ 🪽 تـهـانـيـنـا، لـقـد حـصـلـت عـلـى عـنـصـر مـلـحـمـي*
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
${pet ? `*⌗╏ 🪽 ${pet} ${getArabicItemName('pet')}*` : ''}${pet && legendary ? '\n' : ''}${legendary ? `*⌗╏ 🪽 ${legendary} ${getArabicItemName('legendary')}*` : ''}${(pet || legendary) && emerald ? '\n' : ''}${emerald ? `*⌗╏ 🪽 ${emerald} ${getArabicItemName('emerald')}*` : ''}
*⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯*
> *⌗╏๋᪶᪲ ᥱꭇᥱᥒ ᑲ᥆𝗍 • MADE BY Johan ๋᪶᪲*`);
    }
};

handler.help = ['فتح', 'open', 'gacha'].map(v => v + ' [crate] [count]');
handler.tags = ['econ', 'section4'];
handler.command = /^(فتح|open|buka|gacha)$/i;

export default handler;

function isNumber(number) {
    if (!number) return number;
    number = parseInt(number);
    return typeof number == 'number' && !isNaN(number);
}