// ═══════════════════════════════════════════════════════════
//  plugins/ق01-الاول.js — القسم الأول: الأساسيات
// ═══════════════════════════════════════════════════════════
import { frame, line, quote, title, num } from './_eren.js'

const up = (ms) => {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60)
  return [d ? `${d} يوم` : '', h ? `${h} ساعة` : '', `${m} دقيقة`].filter(Boolean).join(' ')
}

const commands = [
    {
    command: ['معلومات', 'botinfo', 'info'],
    desc: 'معلومات البوت',
    run: async (c) => {
      const total = Object.keys(global.plugins || {}).length
      await c.reply(frame([
        title('ᥱꭇᥱᥒ ᑲ᥆𝗍'),
        line(`الإصدار: ${global.botVersion || '1.0.2'}`),
        line(`الإضافات: ${total}`),
        line(`الشغلة: ${up(process.uptime() * 1000)}`),
        line(`البادئة: ${c.prefix}`),
        line('MADE BY Johan'),
      ]))
    },
  },
  {
    command: ['ايدي', 'id'],
    desc: 'ايديك',
    run: async (c) => {
      const u = global.db?.data?.users?.[c.m.sender]
      const rows = [title('ايديك'), line(`الرقم: ${num(c.m.sender)}`), line(`الاسم: ${u?.name || c.m.pushName || '؟'}`)]
      if (!u) rows.push(line('مفيش حساب ليك في الداتا لسه'))
      else {
        if (u.level !== undefined) rows.push(line(`المستوى: ${u.level}`))
        if (u.money !== undefined) rows.push(line(`الرصيد: ${u.money}`))
      }
      await c.reply(frame(rows))
    },
  },
    {
    command: ['يومي', 'daily'],
    desc: 'مكافأة يومية',
    run: async (c) => {
      const u = global.db?.data?.users?.[c.m.sender]
      if (!u) return c.reply(frame([line('مفيش حساب ليك لسه')]))
      const now = Date.now()
      const wait = 86400000 - (now - (u.lastdaily || 0))
      if (wait > 0) return c.reply(frame([line(`استلمت النهاردة — فاضل ${up(wait)}`)]))
      const gain = 500 + Math.floor(Math.random() * 500)
      u.money = (u.money || 0) + gain
      u.lastdaily = now
      await c.reply(frame([line(`خدت ${gain} من النقاط`), line(`رصيدك: ${u.money}`)]))
    },
  },
    {
    command: ['الوقت', 'time'],
    desc: 'الوقت والتاريخ',
    run: async (c) => {
      const d = new Date()
      await c.reply(frame([title('الوقت'), line(d.toLocaleTimeString('ar-EG')), line(d.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))]))
    },
  },
  {
    command: ['البادئة', 'prefix'],
    desc: 'بادئة الأوامر',
    run: async (c) => c.reply(frame([line(`البادئة الحالية: ${c.prefix}`), quote(`${c.prefix}اوامر`)]))
  },
]

export const section = 4
export default { section, commands }
