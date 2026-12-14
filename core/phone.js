// core/phone.js — مكان واحد لتنضيف رقم واتساب اللي بيكتبه أي حد.
// بيقبل أي صيغة: + ومسافات وشرطات وأقواس وحروف وأرقام عربي/فارسي/عرض كامل.
// الأصفار اللي في الأول بتتشال. الرقم اللي جاي محلي (صفر واحد في الأول) بيتعلّم
// إنه ناقص كود دولة، ولو طلع موبايل مصري (10 أرقام بيبدأ بـ1) بنكمّل 20.
// بعد كده بيتحقق من الطول بس (8 لـ15 رقم).

export const PHONE_ERROR = 'الرقم مش صالح — اكتبه بالأرقام بس مع كود الدولة (من 8 لـ15 رقم).';
export const EGYPT_CODE = '20';

/** تنضيف + معلومات: الأرقام بس، وهل كان محلي (صفر واحد في الأول) ولا دولي (00). */
export function cleanPhoneInfo(input) {
  let s = String(input == null ? '' : input);
  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)); // ٠-٩
  s = s.replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0)); // ۰-۹
  s = s.replace(/[\uFF10-\uFF19]/g, (d) => String(d.charCodeAt(0) - 0xFF10)); // ０-９
  s = s.replace(/\D/g, '');           // + والمسافات والشرطات والأقواس والحروف
  const international = s.startsWith('00');   // 00 = بادئة دولية
  const local = !international && /^0\d/.test(s); // صفر واحد في الأول = كتابة محلية
  s = s.replace(/^0+/, '');           // الأصفار اللي في الأول بتتشال
  return { digits: s, local, international };
}

export function cleanPhone(input) {
  return cleanPhoneInfo(input).digits;
}

export function phoneIsValid(digits) {
  return /^\d{8,15}$/.test(String(digits || ''));
}

/** موبايل مصري مكتوب محلي (10 أرقام بيبدأ بـ1)؟ بيرجع الشكل بكود الدولة، أو null. */
export function egyptFix(digits) {
  const d = String(digits || '');
  return /^1\d{9}$/.test(d) ? EGYPT_CODE + d : null;
}

/**
 * normalizePhone — الشكل اللي بيتحفظ ويتستخدم في الربط.
 *   digits    : الأرقام زي ما اتكتبت بعد التنضيف (بدون أصفار)
 *   number    : الرقم اللي المفروض نربط بيه (بكود الدولة لو كان محلي مصري)
 *   attempts  : محاولات الربط بالترتيب — الشكل الصح الأول، وبعدين زي ما هو (مرة واحدة بس)
 */
export function normalizePhone(input) {
  const info = cleanPhoneInfo(input);
  const digits = info.digits;
  const alt = egyptFix(digits);
  if (!phoneIsValid(digits)) {
    return { ok: false, digits, local: info.local, alt, error: PHONE_ERROR, number: digits, attempts: [] };
  }
  const number = alt || digits;
  const attempts = [number, digits].filter((v, i, a) => v && a.indexOf(v) === i);
  return { ok: true, digits, number, alt, local: info.local, e164: '+' + number, attempts };
}

export default normalizePhone;
