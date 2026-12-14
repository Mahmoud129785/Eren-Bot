// ═══════════════════════════════════════════════════════════
//  plugins/_eren.js — مشترك لأقسام ايرين: عميل Vexel API + أدوات إرسال
//  كل حاجة في البوت بتيجي من https://api.vexeldev.bond
// ═══════════════════════════════════════════════════════════
import axios from 'axios'
import { DIV, FOOT } from '../core/soso-compat.js'

export const API = 'https://api.vexeldev.bond/api'
const http = axios.create({ baseURL: API, timeout: 90000, headers: { 'user-agent': 'EREN-Bot/1.0' } })

export async function apiGet(path, params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''))
  const { data } = await http.get(path, { params: clean })
  if (!data || data.success === false) throw new Error(data?.error || 'الطلب فشل')
  return data
}

export async function apiPost(path, body = {}) {
  const { data } = await http.post(path, body)
  if (!data || data.success === false) throw new Error(data?.error || 'الطلب فشل')
  return data
}

export const frame = (lines) => [DIV, ...lines.filter(Boolean), FOOT, DIV].join('\n')
export const line = (t) => `*⌗╏${t}*`
export const quote = (t) => `> *⌗╏${t}*`
export const title = (t) => `*⌗╏๋᪶᪲ ${t} ๋᪶᪲*`

export const linkOf = (t) => (String(t || '').match(/https?:\/\/[^\s]+/) || [])[0] || ''
export const num = (t) => String(t || '').replace(/[^\d]/g, '')

// تنزيل بايتات من لينك رجّعه الـAPI
export async function media(url, maxMB = 190) {
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 240000, maxContentLength: maxMB * 1024 * 1024 })
  return Buffer.from(res.data)
}

export const PLATFORMS = [
  ['ytmusic', 'يوتيوب ميوزك'], ['youtube', 'يوتيوب'], ['tiktok', 'تيك توك'], ['instagram', 'انستجرام'],
  ['x', 'تويتر X'], ['threads', 'ثريدز'], ['capcut', 'كاب كات'], ['likee', 'لايكي'],
  ['dailymotion', 'ديلي موشن'], ['pinterest', 'بنترست'], ['spotify', 'سبوتيفاي'], ['soundcloud', 'ساوند كلاود'],
  ['bandcamp', 'باندكامب'], ['twitch', 'تويتش'], ['bluesky', 'بلو سكاي'], ['telegram', 'تليجرام'],
  ['tumblr', 'تمبلر'], ['kick', 'كيك'], ['facebook', 'فيسبوك'],
]

export const AI_MODELS = [
  ['std', 'الافتراضي'], ['gpt', 'GPT'], ['gpt6', 'GPT-6'], ['claude', 'Claude'], ['gemini', 'Gemini'],
  ['glm', 'GLM'], ['glm53', 'GLM-5.3'], ['qwen', 'Qwen'], ['qwen37', 'Qwen-3.7'], ['deepseek', 'DeepSeek'],
  ['llama31', 'Llama 3.1'], ['llama33', 'Llama 3.3'], ['gemma', 'Gemma'], ['gptoss', 'GPT-OSS'],
  ['minimax', 'MiniMax'], ['hy3', 'Hunyuan 3'],
]

export default { apiGet, apiPost, frame, line, quote, title, linkOf, num, media, PLATFORMS, AI_MODELS, API }
