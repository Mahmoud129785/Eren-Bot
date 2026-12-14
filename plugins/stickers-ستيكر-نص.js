// ═══════════════════════════════════════════════════════════
//  plugins/ق06-الملصقات.js — القسم 6: الملصقات (من كانيكي) + حزمة
// ═══════════════════════════════════════════════════════════
import { frame, line, quote } from './_eren.js';
import { sticker, support } from '../core/sticker.js'

// core/sticker.js بيقرأ global.support — نضمن إنه موجود
if (!global.support) global.support = support

;
;

;

const commands = [
  {
    command: ['ستيكر-نص', 'ttp'],
    desc: 'ملصق نص',
    run: async (c) => {
      if (!c.text) return c.reply(frame([line('اكتب النص'), quote(`${c.prefix}ستيكر-نص مرحبا`)]))
      const txt = c.text.slice(0, 60).replace(/[<>&]/g, '')
      const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#0b1020"/><text x="50%" y="50%" font-size="56" fill="#ffffff" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${txt}</text></svg>`
      const { default: sharp } = await import('sharp')
      const webp = await sharp(Buffer.from(svg)).webp().toBuffer()
      await c.sticker(webp)
    },
  }
]

export const section = 5
export default { section, commands }
