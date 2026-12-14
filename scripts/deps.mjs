// ═══════════════════════════════════════════════════════════
//  scripts/deps.mjs — فحص الاعتماديات: كل import/require في المشروع
//  الاستخدام:  node scripts/deps.mjs [--json]
//  بيطلع أي مكتبة مستخدمة في الكود ومش موجودة في node_modules،
//  وأي import نسبي بيشاور على ملف مش موجود. exit 1 لو فيه نقص.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const req = createRequire(path.join(ROOT, 'package.json'))
const BUILTIN = new Set(req('module').builtinModules)
const SKIP = new Set(['node_modules', 'Sessions', 'logs', 'tmp', 'temp', 'jadibts', 'backups',
  '_old_root', '_old_kaneki_plugins', '_broken_plugins', 'tmp_zips', 'media', '.git'])

const files = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue
    const full = path.join(dir, e.name)
    if (e.isDirectory()) { walk(full); continue }
    if (/\.(m?js|cjs)$/.test(e.name)) files.push(full)
  }
})(ROOT)

const RE = [
  /\bimport\s+[^;'"`]*?from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s+[^;'"`]*?from\s*['"]([^'"]+)['"]/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
]

const pkgOf = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0])

function relExists(from, spec) {
  const base = path.resolve(path.dirname(from), spec)
  return [base, base + '.js', base + '.mjs', base + '.cjs', base + '.json',
    path.join(base, 'index.js'), path.join(base, 'index.mjs'), path.join(base, 'index.cjs')]
    .some((p) => fs.existsSync(p) && fs.statSync(p).isFile())
}

const missing = new Map()
const brokenRel = []
let specs = 0

for (const f of files) {
  let src = fs.readFileSync(f, 'utf8')
  src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1') // بدون تعليقات
  const seen = new Set()
  for (const re of RE) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(src))) seen.add(m[1])
  }
  for (const spec of seen) {
    if (!spec || !/^[@a-zA-Z0-9_.\/-]/.test(spec)) continue
    if (spec.startsWith('node:') || BUILTIN.has(spec)) continue
    specs += 1
    if (spec.startsWith('.')) {
      if (!relExists(f, spec)) brokenRel.push(`${path.relative(ROOT, f)} -> ${spec}`)
      continue
    }
    if (spec.startsWith('/')) {
      if (!fs.existsSync(spec)) brokenRel.push(`${path.relative(ROOT, f)} -> ${spec}`)
      continue
    }
    const name = pkgOf(spec)
    if (!fs.existsSync(path.join(ROOT, 'node_modules', name, 'package.json'))) {
      if (!missing.has(name)) missing.set(name, new Set())
      missing.get(name).add(path.relative(ROOT, f))
    }
  }
}

const out = {
  files: files.length,
  importSpecs: specs,
  missingPackages: [...missing.entries()].map(([name, where]) => ({ name, files: [...where] })),
  brokenRelative: brokenRel,
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(out, null, 2))
} else {
  console.log(`ملفات: ${out.files}  •  imports: ${out.importSpecs}`)
  console.log(`مكتبات ناقصة: ${out.missingPackages.length}`)
  for (const m of out.missingPackages) console.log(`  ✖ ${m.name}  (${m.files.length} ملف)`)
  console.log(`imports نسبية مكسورة: ${out.brokenRelative.length}`)
  for (const b of out.brokenRelative.slice(0, 10)) console.log('  ✖ ' + b)
  if (!out.missingPackages.length && !out.brokenRelative.length) console.log('✅ كل الاعتماديات موجودة — مفيش مكتبة ناقصة')
}
process.exit(out.missingPackages.length || out.brokenRelative.length ? 1 : 0)
