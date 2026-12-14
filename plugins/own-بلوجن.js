// plugins/بلوقن.js
//  ƙᥲᥒᥱƙ𝗂 ᑲ᥆𝗍 - إدارة البلوقنات 

import fs from "fs";
import path from "path";
import { downloadContentFromMessage, generateWAMessageFromContent, proto, generateMessageIDV2 } from "@whiskeysockets/baileys";

const SEP = '⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯';

function box(lines) {
    return `${SEP}\n${lines.join('\n')}\n${SEP}`;
}

let handler = async (m, { conn, args, usedPrefix }) => {

    const react = async (e) => {
        try { await conn.sendMessage(m.chat, { react: { text: e, key: m.key } }); } catch {}
    };

    const pluginsDir = path.dirname(global.__filename(import.meta.url, true));
    const currentFile = path.basename(global.__filename(import.meta.url, true));
    const getPlugins = () => fs.readdirSync(pluginsDir).filter(f => f.endsWith(".js") && f !== currentFile);

    const findPlugin = (name) => {
        let searchName = name.replace(/\.js$/i, "").trim().toLowerCase();
        searchName = searchName.replace(/\s+/g, '-');
        const allFiles = getPlugins();
        
        let found = allFiles.find(f => f.toLowerCase() === searchName + ".js");
        if (found) return found;
        
        found = allFiles.find(f => f.replace(/-/g, '_').toLowerCase() === searchName.replace(/-/g, '_') + ".js");
        if (found) return found;
        
        found = allFiles.find(f => f.toLowerCase().includes(searchName));
        if (found) return found;
        
        found = allFiles.find(f => searchName.includes(f.replace(".js", "").toLowerCase()));
        if (found) return found;
        
        return null;
    };

    const action = (args[0] || "").toLowerCase();

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // عرض — عرض الكود
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    if (/^(عرض|show|get)$/i.test(action)) {
        const nameArg = args.slice(1).join(" ").trim();
        if (!nameArg) {
            return m.reply(box([
                ' عـرض بـلـوقـن',
                ` استخـــدام: ${usedPrefix}بلوقـــن عــرض <اســم>`
            ]));
        }

        const foundFile = findPlugin(nameArg);
        if (!foundFile) {
            await react("");
            return m.reply(box([
                ` الملـــف "${nameArg}" غيــر موجـــود`,
                ' جـرب .بـلـوقـن لـسـت لـعـرض كـل الـمـلـفـات'
            ]));
        }

        const filePath = path.join(pluginsDir, foundFile);
        const code = fs.readFileSync(filePath, "utf-8");

        await react("");

        try {
            const codeLines = code.split('\n');
            const codeBlocks = codeLines.map((line) => {
                let highlightType = 1;
                if (line.trim().startsWith('//') || line.trim().startsWith('/*')) highlightType = 2;
                else if (line.trim().startsWith('import')) highlightType = 3;
                else if (line.trim().startsWith('export') || line.trim().startsWith('handler')) highlightType = 4;
                
                return {
                    highlightType: Math.min(highlightType, 4),
                    codeContent: line + '\n'
                };
            });

            const richMessage = {
                richResponseMessage: {
                    messageType: 1,
                    submessages: [
                        {
                            messageType: 2,
                            messageText: `\n *${foundFile}*\n الحجـــم: ${(code.length / 1024).toFixed(2)} KB\n ${codeLines.length} سطــر\n`,
                        },
                        {
                            messageType: 5,
                            codeMetadata: {
                                codeLanguage: "javascript",
                                codeBlocks: codeBlocks.slice(0, 100)
                            }
                        }
                    ],
                    contextInfo: {
                        isForwarded: true,
                        forwardingScore: 1,
                        forwardedAiBotMessageInfo: { 
                            botJid: "867051314767696@bot"
                        },
                        forwardOrigin: 4
                    }
                }
            };

            const msg = await generateWAMessageFromContent(m.chat, { 
                botForwardedMessage: { message: richMessage } 
            }, {
                senderId: conn.user.id,
                userJid: conn.user.id,
                messageId: generateMessageIDV2(conn.user.id),
                quoted: m
            });

            await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
            
        } catch (metaErr) {
            console.error("Meta AI Error:", metaErr);
            const copyButton = {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: ' نـسـخ الـكـود',
                    copy_code: code
                })
            };

            const menuText = box([
                ` ${foundFile}`,
                ` الحجـــم: ${(code.length / 1024).toFixed(2)} KB`,
                ` عـدد الأسـطـر: ${code.split('\n').length}`,
                '🪽 اضـغـط عـلـى الـزر أدنـاه لـنـسـخ الـكـود'
            ]);

            const interactiveMessage = {
                body: { text: menuText },
                footer: { text: '> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*' },
                nativeFlowMessage: {
                    buttons: [copyButton]
                }
            };

            const msg2 = generateWAMessageFromContent(m.chat, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            }, { userJid: conn.user.jid, quoted: m });

            await conn.relayMessage(m.chat, msg2.message, { messageId: msg2.key.id });
        }
        return;
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // لست — عرض كل البلوقنات
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    if (/^(لست|list)$/i.test(action)) {
        const plugins = getPlugins();
        if (!plugins.length) {
            await react("");
            return m.reply(box([' لا يـوجـد بـلـوقـنـات']));
        }

        let lines = [' قـائـمـة الـبـلـوقـنـات'];
        plugins.forEach((f, i) => {
            const name = f.replace(".js", "");
            lines.push(`${i + 1}. ${name}`);
        });
        lines.push(` الـمـجـمـوع: ${plugins.length} بـلـوقـن`);

        await react("");
        return m.reply(box(lines));
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // حذف — حذف البلوقن
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    if (/^(حذف|delete|del|remove)$/i.test(action)) {
        const nameArg = args.slice(1).join(" ").trim();
        if (!nameArg) {
            return m.reply(box([
                '🪽 حـذف بـلـوقـن',
                ` استخـــدام: ${usedPrefix}بلوقـــن حــذف <اســم>`
            ]));
        }

        const foundFile = findPlugin(nameArg);
        if (!foundFile) {
            await react("");
            return m.reply(box([
                ` الملـــف "${nameArg}" غيــر موجـــود`,
                ' جـرب .بـلـوقـن لـسـت لـعـرض كـل الـمـلـفـات'
            ]));
        }

        const filePath = path.join(pluginsDir, foundFile);
        const code = fs.readFileSync(filePath, "utf-8");
        const fileSize = (code.length / 1024).toFixed(2);
        const lineCount = code.split('\n').length;

        fs.unlinkSync(filePath);
        if (global.plugins?.[foundFile]) delete global.plugins[foundFile];

        await react("🪽");
        return m.reply(box([
            '🪽 تـم حـذف الـبـلـوقـن',
            ` الـمـلـف: ${foundFile}`,
            ` الحجـــم: ${fileSize} KB`,
            ` الأسـطـر: ${lineCount}`
        ]));
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // اضف — إضافة بلوقن جديد
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    if (/^(اضف|اضافه|اضافة|add)$/i.test(action)) {
        const quoted = m.quoted;
        if (!quoted) {
            await react("");
            return m.reply(box([' رد عـلـى كـود أو مـلـف الـبـلـوقـن']));
        }

        let code = "";
        let fileName = "";

        const docMsg = quoted.message?.documentMessage ||
            quoted.message?.documentWithCaptionMessage?.message?.documentMessage || null;

        if (docMsg) {
            let buffer;
            try { buffer = await quoted.download(); } catch {
                try {
                    const stream = await downloadContentFromMessage(docMsg, "document");
                    const chunks = [];
                    for await (const c of stream) chunks.push(c);
                    buffer = Buffer.concat(chunks);
                } catch (e) {
                    await react("");
                    return m.reply(`⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯
*⌗╏الملـــف مــش اتحـــمّــل : ${e.message}*

> *⦂ \`𝙼𝙰𝙳𝙴 𝙱𝚈\` ⥃ ╵ȷ᥆һᥲᥒ╷*
⌯┈ ─꯭─┈  • ๋𝆺🪽𝆺 ๋•   ┈─꯭─ ┈⌯`);
                }
            }
            const baseName = (docMsg.fileName || `plugin_${Date.now()}`).replace(/\.js$/i, "");
            fileName = `${baseName}.js`;
            code = buffer.toString("utf-8");
        } else {
            code = quoted.text || quoted.body || "";
            if (!code.trim()) {
                await react("");
                return m.reply(box([' الـرسـالـة مـش فـيـهـا كـود']));
            }
            
            let extractedName = null;
            
            const cmdMatch1 = code.match(/handler\.command\s*=\s*\/\^\(?([^)\/|\\s]+)/);
            if (cmdMatch1) extractedName = cmdMatch1[1].trim();
            
            if (!extractedName) {
                const cmdMatch2 = code.match(/handler\.command\s*=\s*\[['"`]([^'"`]+)['"`]\]/);
                if (cmdMatch2) extractedName = cmdMatch2[1].trim();
            }
            
            if (!extractedName) {
                const cmdMatch3 = code.match(/command\s*:\s*['"`]([^'"`]+)['"`]/);
                if (cmdMatch3) extractedName = cmdMatch3[1].trim();
            }
            
            if (!extractedName) {
                const fileMatch = code.match(/\/\/\s*(?:plugins|commands)\/([a-zA-Z0-9_-]+)\.js/);
                if (fileMatch) extractedName = fileMatch[1].trim();
            }
            
            if (!extractedName) {
                const commentMatch = code.match(/\/\/\s*(.+?)(?:\n|$)/);
                if (commentMatch) {
                    let comment = commentMatch[1].trim();
                    comment = comment.replace(/[^\w\s\u0600-\u06FF_-]/g, '').trim();
                    if (comment.length > 3 && comment.length < 40) {
                        extractedName = comment.replace(/\s+/g, '-').toLowerCase();
                    }
                }
            }
            
            if (!extractedName) {
                extractedName = `plugin_${Date.now()}`;
            }
            
            fileName = `${extractedName}.js`;
        }

        const savePath = path.join(pluginsDir, fileName);
        const isEdit = fs.existsSync(savePath);
        fs.writeFileSync(savePath, code, "utf-8");

        const fileSize = (code.length / 1024).toFixed(2);
        const lineCount = code.split('\n').length;

        await react("");
        return m.reply(box([
            isEdit ? '🪽 تــم التعديـــل' : ' تــم الإضافـــة',
            ` الـمـلـف: ${fileName}`,
            ` الـحـجـم: ${fileSize} KB`,
            ` الأسـطـر: ${lineCount}`
        ]));
    }

    // القائمـــة الافتراضيـــة
    await react("");
    const helpText = box([
        ' إدارة البلوقنـــات',
        ' لســت - قائمـــة كــل البلوقنـــات',
        ' عــرض - عــرض كــود البلوقـــن',
        ' اضــف - إضافـــة بلوقـــن جديـــد',
        '🪽 حــذف - حــذف بلوقـــن',
        ` مـثـال: ${usedPrefix}بلوقن عرض menu`
    ]);

    return m.reply(helpText);
};

handler.help = ["بلوقن لست", "بلوقن عرض", "بلوقن اضف", "بلوقن حذف"];
handler.tags = ["owner",'section10'];
handler.command = /^(بلوجن|plugin|plugins)$/i;
handler.owner = true;

handler.execOwner = true
export default handler;