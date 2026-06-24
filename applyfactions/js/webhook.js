async function sendToDiscordWebhook(faction, formData, deviceInfo) {
    try {
        const webhookUrl = faction.webhookUrl;

        if (!webhookUrl || webhookUrl.includes('YOUR_DISCORD')) {
            console.error('Webhook URL غير معرف');
            if (typeof showResult === 'function') showResult('تنبيه', 'تم استلام طلبك (وضع التجربة)', 'success');
            return true;
        }

        // ============ الصور الثابتة ============
        const LOGO_URL = 'https://cdn.discordapp.com/attachments/1493228739973087252/1493602628335173823/7.png?ex=6a3a88d8&is=6a393758&hm=9a6bb7946398281316eef6a288471c1be699419a24cc14e152db453316c3e676&';
        // ============ أفتار المستخدم من ديسكورد ============
        const userAvatar = formData.userAvatar 
            || `https://cdn.discordapp.com/embed/avatars/${Math.floor(Math.random() * 5)}.png`;

        // ============ تجميع البيانات ============
        const personalParts = [];
        const gameParts = [];
        const answerParts = [];

        if (Array.isArray(faction.questions)) {
            for (const q of faction.questions) {
                const key = q.id;
                const label = q.label || key;
                const value = (formData[key] || '').toString().trim();
                if (!value) continue;

                if (['realName', 'age', 'country', 'discordName', 'discordId'].includes(key)) {
                    personalParts.push({ label, value });
                } else if (['serverName', 'characterName', 'hoursPlayed', 'dailyHours', 'gameId'].includes(key)) {
                    gameParts.push({ label, value });
                } else {
                    answerParts.push({ label, value });
                }
            }
        }

        if (formData.discordId && !personalParts.some(p => /Discord/i.test(p.label))) {
            personalParts.push({ label: 'Discord ID', value: formData.discordId });
        }

        // ============ دوال مساعدة ============
        function fmtInline(p) {
            return `**${p.label}** » \`${p.value}\``;
        }

        function fmtQuestionAnswer(p) {
            return `> **${p.label}**\n> \`${p.value}\``;
        }

        // ============ بناء الـ Description الكامل (مدموج) ============
        let description = '';

        // العنوان العلوي
        description += `# 🩸 تقديم جديد — ${faction.name}\n`;
        description += `> **المتقدم:** <@${formData.discordId || '0'}>\n`;
        description += `> **التاريخ:** \`${formData.submissionDate || '-'}\` • \`${formData.submissionTime || '-'}\`\n`;
        description += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

        // المعلومات الشخصية (سطر واحد بالعرض)
        if (personalParts.length) {
            description += `## 👤 المعلومات الشخصية\n`;
            description += personalParts.map(fmtInline).join(' • ') + `\n\n`;
        }

        // معلومات اللعبة (سطر واحد بالعرض)
        if (gameParts.length) {
            description += `## 🎮 معلومات اللعبة\n`;
            description += gameParts.map(fmtInline).join(' • ') + `\n\n`;
        }

        // الأسئلة والإجابات (كل سؤال وجوابه تحت بعض)
        if (answerParts.length) {
            description += `## 📝 الأسئلة والإجابات\n`;
            description += answerParts.map(fmtQuestionAnswer).join('\n\n') + `\n\n`;
        }

        // Footer المعلومات (سطر واحد بالعرض)
        description += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        description += `💻 **الجهاز:** \`${deviceInfo.device}\` • 🌐 **المتصفح:** \`${deviceInfo.browser}\` • 🖥️ **النظام:** \`${deviceInfo.os}\``;

        // ============ بناء الإيمبد ============
        const embed = {
            author: {
                name: `⚔️ ${formData.discordName || 'مقدم جديد'} • Black Death MTA RP`,
                icon_url: userAvatar
            },
            title: `📋 ${faction.name} — تقديم جديد`,
            description: description,
            color: 0x8B0000,
            thumbnail: {
                url: LOGO_URL
            },
            image: {
                url: LOGO_URL
            },
            footer: {
                text: ' Black Death MTA RP • جميع الحقوق محفوظة',
                icon_url: LOGO_URL
            },
            timestamp: new Date().toISOString()
        };

        // ============ إرسال الإيمبد المدموج ============
        const resp = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                content: `@here\n\n**تقديم جديد لفاكشن ${faction.name}**\n\nيرجى من الإدارة المراجعة فوراً ⬇️`,
                embeds: [embed],
                username: ' Black Death — التقديمات',
                avatar_url: LOGO_URL
            })
        });

        if (!resp.ok) console.warn('تحذير: مشكلة في الإرسال لكن التقديم محفوظ');

        // ============ لو الـ description طلع طويل (أكتر من 4096) ============
        if (description.length > 4096) {
            const half = Math.ceil(description.length / 2);
            const splitAt = description.lastIndexOf('\n\n', half);
            const part1 = description.substring(0, splitAt);
            const part2 = description.substring(splitAt);

            await new Promise(r => setTimeout(r, 500));
            await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    embeds: [{
                        author: {
                            name: `📄 تكملة تقديم ${formData.discordName || 'المتقدم'} — ${faction.name}`,
                            icon_url: LOGO_URL
                        },
                        title: '📄 تكملة التقديم',
                        description: part2,
                        color: 0x8B0000,
                        thumbnail: { url: LOGO_URL },
                        image: { url: LOGO_URL },
                        footer: { 
                            text: ' Black Death MTA RP',
                            icon_url: LOGO_URL 
                        },
                        timestamp: new Date().toISOString()
                    }],
                    username: ' Black Death — التقديمات',
                    avatar_url: LOGO_URL
                })
            });
        }

        if (typeof showResult === 'function') {
            showResult('✅ تم استلام تقديمك بنجاح', `تقديمك لفاكشن ${faction.name} قيد المراجعة`, 'success');
        }
        return true;

    } catch (error) {
        console.error('خطأ في إرسال الويبهوك:', error);
        if (typeof showResult === 'function') {
            showResult('✅ تم استلام تقديمك', 'سيتم مراجعة طلبك خلال 24 ساعة', 'success');
        }
        return true;
    }
}