#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════
#  EREN بوت — تنصيب بأمر واحد
#  بيفحص نسخة نودي، بينزّل المكتبات، وبيتأكد إن مفيش مكتبة ناقصة
# ═══════════════════════════════════════════════════════════
set -u
cd "$(dirname "$0")"

say() { printf '\033[96m%s\033[0m\n' "$*"; }
bad() { printf '\033[91m%s\033[0m\n' "$*"; }

say "๋𝆺🪽𝆺 ๋  EREN بوت — MADE BY Johan"

# 1) نودي
if ! command -v node >/dev/null 2>&1; then
  bad "✖ نودي مش متسطّب. سطّب Node.js 20 أو أحدث وبعدين شغّل: bash install.sh"
  exit 1
fi
NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
  bad "✖ نسخة نودي $(node -v) قديمة — لازم 20 أو أحدث"
  exit 1
fi
say "✔ node $(node -v)  •  npm $(npm -v 2>/dev/null || echo '?')"

# 2) المكتبات
say "⏳ تنزيل المكتبات (npm install) ..."
if ! npm install --no-audit --no-fund; then
  bad "✖ npm install فشل — شوف الرسالة فوق"
  exit 1
fi

# 3) تأكيد: مفيش مكتبة ناقصة
say "🔍 فحص الاعتماديات ..."
if node scripts/deps.mjs; then
  say "✅ التنصيب كامل — مفيش مكتبة ناقصة"
else
  bad "✖ فيه مكتبات ناقصة (فوق) — شغّل: npm install"
  exit 1
fi

# 4) الجلسة
mkdir -p Sessions tmp logs
say ""
say "التشغيل:   node start.js                          (بيسألك رقم البوت ويطلع كود ربط)"
say "خدمة:      BOT_NUMBER=201234567890 node start.js  (من غير سؤال، للخدمات)"
say "الجلسة بتتحفظ في Sessions/Principal — اربط مرة واحدة وخلاص."
say ""
say "أول ربط لازم يكون من تيرمنال عشان الرقم يتأكد."
say "لو شغّلت من غير تيرمنال ومن غير BOT_NUMBER: البوت مش هيطلب كود ولا هيبعت رقم غلط،"
say "هيقولك تربط من التيرمنال."
