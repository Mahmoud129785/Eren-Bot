// ═══════════════════════════════════════════════════════════
//  plugins/ق06-الملصقات.js — القسم 6: الملصقات (من كانيكي) + حزمة
// ═══════════════════════════════════════════════════════════
import { frame, line } from './_eren.js';
import { sticker, support } from '../core/sticker.js'

// core/sticker.js بيقرأ global.support — نضمن إنه موجود
if (!global.support) global.support = support

;
;

;

const commands = [
  {
    command: ['فك-ستيكر', 'toimg'],
    desc: 'ملصق → صورة',
    run: async (c) => {
      const buf = await c.mediaBuffer()
      if (!buf) return c.reply(frame([line('ابعت الملصق أو رد عليه')]))
      const { default: sharp } = await import('sharp')
      const png = await sharp(buf, { animated: false }).png().toBuffer()
      await c.img(png, frame([line('اتفك')]))
    },
  }
]

export const section = 5
export default { section, commands }
