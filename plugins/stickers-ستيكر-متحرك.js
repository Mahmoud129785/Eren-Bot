// ═══════════════════════════════════════════════════════════
//  plugins/ق06-الملصقات.js — القسم 6: الملصقات (من كانيكي) + حزمة
// ═══════════════════════════════════════════════════════════
import { frame, line } from './_eren.js';
import { sticker, support } from '../core/sticker.js'

// core/sticker.js بيقرأ global.support — نضمن إنه موجود
if (!global.support) global.support = support

;
;

async function toSticker(c, buf) {
  const out = await sticker(buf)
  await c.sticker(out)
  return out
}

const commands = [
  {
    command: ['ستيكر-متحرك', 'sticker-video'],
    desc: 'فيديو/صورة متحركة → ملصق متحرك',
    run: async (c) => {
      const buf = await c.mediaBuffer()
      if (!buf) return c.reply(frame([line('ابعت فيديو قصير أو صور متحركة')]))
      await toSticker(c, buf)
    },
  }
]

export const section = 5
export default { section, commands }
