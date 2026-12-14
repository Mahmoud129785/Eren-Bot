import { EREN } from './helpers/decoration.js'
import { areJidsSameUser } from '@whiskeysockets/baileys'


const SEC = 'قـسـم اوامـر الأعـضـاء'

let handler = async (m, { conn, args, participants }) => {
  let users = Object.entries(global.db.data.users).map(([key, value]) => {
    return {...value, jid: key}
  })
  let sortedExp = users.map(toNumber('exp')).sort(sort('exp'))
  let sortedLim = users.map(toNumber('diamond')).sort(sort('diamond'))
  let sortedLevel = users.map(toNumber('level')).sort(sort('level'))
  let usersExp = sortedExp.map(enumGetKey)
  let usersLim = sortedLim.map(enumGetKey)
  let usersLevel = sortedLevel.map(enumGetKey)
  let len = args[0] && args[0].length > 0 ? Math.min(50, Math.max(parseInt(args[0]), 9)) : Math.min(9, sortedExp.length)

  const who = (jid) => participants.some(p => areJidsSameUser(jid, p.id)) ? `(${conn.getName(jid)}) wa.me/${jid.split`@`[0]}` : `@${jid.split`@`[0]}`

  let text = EREN(SEC, [
    '🪽 تـرتـيـب الـمـتـصـدريـن',
    '---',
    `🪽 أعـلـى ${len} XP`,
    `🪽 أنـت: ${usersExp.indexOf(m.sender) + 1} مـن ${usersExp.length}`,
    ...sortedExp.slice(0, len).map(({ jid, exp }, i) => `${i + 1}. ${who(jid)} XP ${exp}`),
    '---',
    `🪽 أعـلـى ${len} ألـمـاسـات`,
    `🪽 أنـت: ${usersLim.indexOf(m.sender) + 1} مـن ${usersLim.length}`,
    ...sortedLim.slice(0, len).map(({ jid, diamond }, i) => `${i + 1}. ${who(jid)} ألـمـاسـات ${diamond}`),
    '---',
    `🪽 أعـلـى ${len} مـسـتـوى`,
    `🪽 أنـت: ${usersLevel.indexOf(m.sender) + 1} مـن ${usersLevel.length}`,
    ...sortedLevel.slice(0, len).map(({ jid, level }, i) => `${i + 1}. ${who(jid)} مـسـتـوى ${level}`)
  ], '🪽')
  conn.reply(m.chat, text, m, {
    mentions: [...usersExp.slice(0, len), ...usersLim.slice(0, len), ...usersLevel.slice(0, len)].filter(v => !participants.some(p => areJidsSameUser(v, p.id) ))
  })

}
handler.help = ['leaderboard']
handler.tags = ['rg', 'section3']
handler.command = ['leaderboard', 'lb', 'top','ترتيب','المتصدرين']
handler.register = true
export default handler

function sort(property, ascending = true) {
  if (property) return (...args) => args[ascending & 1][property] - args[!ascending & 1][property]
  else return (...args) => args[ascending & 1] - args[!ascending & 1]
}

function toNumber(property, _default = 0) {
  if (property) return (a, i, b) => {
    return {...b[i], [property]: a[property] === undefined ? _default : a[property]}
  }
  else return a => a === undefined ? _default : a
}

function enumGetKey(a) {
  return a.jid
}
