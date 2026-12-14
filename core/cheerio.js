// ────────────────────────────────────────────────────────────
//  core/cheerio.js — نقطة استيراد واحدة لـ cheerio
//  cheerio 1.x (نسخة البانل) بيصدّر named exports بس ومفيش default،
//  بينما 1.0.0-rc.12 (نسخة السيرفر) بيصدّر default.
//  الملف ده بيمسك الحالتين، فأي بلجن يستورد منه يشتغل على الاتنين.
// ────────────────────────────────────────────────────────────

import * as cheerioNS from 'cheerio'

const cheerio = cheerioNS.default ?? cheerioNS

export const load = cheerio.load ?? cheerioNS.load
export const loadBuffer = cheerio.loadBuffer ?? cheerioNS.loadBuffer
export const html = cheerio.html ?? cheerioNS.html
export const xml = cheerio.xml ?? cheerioNS.xml
export const text = cheerio.text ?? cheerioNS.text

export default cheerio
