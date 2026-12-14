import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

let handler = async (m, { conn, usedPrefix = '.' }) => {
    await m.react('')
    
    try {
        // قراءة ملف package.json
        const packagePath = path.join(__dirname, '../package.json')
        if (!fs.existsSync(packagePath)) {
            return m.reply('⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏ملــف package.json مــش موجـــود*\n\n> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯')
        }
        
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'))
        const allDependencies = {
            ...packageJson.dependencies,
            ...packageJson.devDependencies
        }
        
        const dependenciesList = Object.keys(allDependencies)
        
        void 0;
// تحديد جميع المجلدات التي قد تحتوي على كود
        const scanDirs = [
            path.join(__dirname, '..'),
            path.join(__dirname, '../plugins'),
            path.join(__dirname, '../lib'),
            path.join(__dirname, '../assets/data'),
            path.join(__dirname, '../settings'),
            path.join(__dirname, '../handler'),
            path.join(__dirname, '../index'),
            path.join(__dirname, '../helpers'),
            path.join(__dirname, '../modules'),
            path.join(__dirname, '../systems'),
            path.join(__dirname, '../core'),
            path.join(__dirname, '../main'),
            path.join(__dirname, '../scripts'),
            path.join(__dirname, '../tools')
        ]
        
        const filesToScan = []
        const scannedExtensions = ['.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx', '.json', '.html', '.vue', '.ejs', '.hbs']
        
        function collectFiles(dir) {
            if (!fs.existsSync(dir)) return
            try {
                const files = fs.readdirSync(dir)
                for (const file of files) {
                    if (file === 'node_modules' || file === '.git' || file === 'dist' || file === 'build' || file === '.cache') continue
                    const filePath = path.join(dir, file)
                    try {
                        const stat = fs.statSync(filePath)
                        if (stat.isDirectory()) {
                            collectFiles(filePath)
                        } else if (scannedExtensions.some(ext => file.endsWith(ext))) {
                            filesToScan.push(filePath)
                        }
                    } catch (err) {
                        continue
                    }
                }
            } catch (err) {
                return
            }
        }
        
        for (const dir of scanDirs) {
            collectFiles(dir)
        }
        
        void 0;
        
        // فحص دقيق لكل مكتبة
        const usedLibraries = new Set()
        const unusedLibraries = []
        const libraryUsageCount = {}
        
        // تهيئة عداد الاستخدام لكل مكتبة
        for (const lib of dependenciesList) {
            libraryUsageCount[lib] = 0
        }
        
        // تحميل محتوى جميع الملفات
        const fileContents = []
        for (const file of filesToScan) {
            try {
                const content = fs.readFileSync(file, 'utf-8')
                fileContents.push({ file, content })
            } catch (err) {
                continue
            }
        }
        
        // فحص المكتبات في كل ملف
        for (const lib of dependenciesList) {
            const escapedLib = lib.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            // أنماط البحث المختلفة
            const patterns = [
                new RegExp(`(?:import|from)\\s+['"]${escapedLib}['"]`, 'i'),
                new RegExp(`require\\(['"]${escapedLib}['"]\\)`, 'i'),
                new RegExp(`require\\.resolve\\(['"]${escapedLib}['"]\\)`, 'i'),
                new RegExp(`import\\(['"]${escapedLib}['"]\\)`, 'i'),
                new RegExp(`from\\s+['"]${escapedLib}['"]`, 'i'),
                new RegExp(`@${escapedLib}`, 'i'),
                new RegExp(`['"]${escapedLib}['"]\\s*:\\s*require`, 'i'),
                new RegExp(`webpack.*${escapedLib}`, 'i'),
                new RegExp(`node_modules/${escapedLib}`, 'i'),
                new RegExp(`packages/${escapedLib}`, 'i'),
                new RegExp(`\\.${escapedLib}\\b`, 'i')
            ]
            
            for (const { file, content } of fileContents) {
                for (const pattern of patterns) {
                    if (pattern.test(content)) {
                        usedLibraries.add(lib)
                        libraryUsageCount[lib]++
                        break
                    }
                }
            }
        }
        
        // المكتبات غير المستخدمة
        for (const lib of dependenciesList) {
            if (!usedLibraries.has(lib)) {
                unusedLibraries.push(lib)
            }
        }
        
        // ترتيب المكتبات غير المستخدمة
        unusedLibraries.sort()
        
        const totalUsed = usedLibraries.size
        const totalUnused = unusedLibraries.length
        const unusedPercent = ((totalUnused / dependenciesList.length) * 100).toFixed(1)
        
        let message = `⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏... تقريـــر المكتبـــات الدقيـــق*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*الإحصائيـــات النهائيـــة*
*⌗╏إجمالـــي المكتبـــات : ${dependenciesList.length}*
*⌗╏المستخدمـــة : ${totalUsed}*
*⌗╏ᥙᥒᥙ᥉ᥱժ : ${totalUnused}*
*⌗╏نسبـــة غيــر المستخـــدم : ${unusedPercent}%*
*⌗╏الملفـــات اللـــي اتفحصـــت : ${filesToScan.length}*


> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`
        
        if (unusedLibraries.length > 0) {
            message += `\n*⌗╏مكتبات مش مستخدمة (${unusedLibraries.length})*\n`
            for (let i = 0; i < Math.min(unusedLibraries.length, 50); i++) {
                const lib = unusedLibraries[i]
                const version = allDependencies[lib] || 'unknown'
                message += `*⌗╏${lib} (${version})*\n`
            }
            if (unusedLibraries.length > 50) {
                message += `\n*⌗╏و${unusedLibraries.length - 50} مكتبة كمان...*`
            }
        } else {
            message += `\nممتــاز! مفيــش مكتبــات مش مستخدمــة!`
        }
        
        // إضافة المكتبات الأكثر استخداماً
        const mostUsed = Object.entries(libraryUsageCount)
            .filter(([_, count]) => count > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
        
        if (mostUsed.length > 0) {
            message += `\n\nأكثــر المكتبــات استخدامــًا\n`
            for (const [lib, count] of mostUsed) {
                message += `*⌗╏${lib} (${count} ملــف)*\n`
            }
        }
        
        message += `\n\n*⌗╏ᑲ᥆𝗍 ᥴꭇᥱժ𝗂𝗍𐑈 :> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*\n*⌗╏ժᥱ᥎ᥱᥣ᥆ρᥱꭇ : ȷ᥆һᥲᥒ*`
        
        // تقسيم الرسالة إذا كانت طويلة
        await conn.sendMessage(m.chat, { text: message }, { quoted: m })
        
        await m.react('')
        
        // عرض أوامر الحذف
        if (unusedLibraries.length > 0) {
            let deleteCmd = 'npm uninstall '
            let batchCount = 0
            let batchSize = 100000
            
            for (let i = 0; i < unusedLibraries.length; i++) {
                deleteCmd += unusedLibraries[i] + ' '
                batchCount++
                if (batchCount >= batchSize && i < unusedLibraries.length - 1) {
                    void 0;
deleteCmd = 'npm uninstall '
                    batchCount = 0
                }
            }
            
            if (deleteCmd !== 'npm uninstall ') {
        void 0;
            }
            
            // warning message merged: no separate send
            }
        
    } catch (error) {
        console.error(error)
        await m.react('')
        await m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯\n*⌗╏خطــأ : ${error.message}*\n\n${error.stack}\n
> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`)
    }
}

handler.command = ['فحص', 'مكتبات', 'packages', 'unused', 'deps']
handler.help = ['فحص']
handler.tags = ['owner','section10']
handler.owner = true
handler.limit = false

handler.execOwner = true
export default handler