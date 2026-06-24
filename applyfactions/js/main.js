// الملف الرئيسي

let currentFaction = null;

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadFactions();
    setupEventListeners();
    generateParticles();
    
    // تعيين معلومات الجهاز تلقائياً
    const deviceInfo = getDeviceInfo();
    document.getElementById('deviceInfo').value = deviceInfo.device;
    document.getElementById('browserInfo').value = deviceInfo.browser;
    document.getElementById('osInfo').value = deviceInfo.os;
    
    // تعيين التاريخ والوقت
    const now = new Date();
    document.getElementById('submissionDate').value = now.toLocaleDateString('ar-EG');
    document.getElementById('submissionTime').value = now.toLocaleTimeString('ar-EG');
});

// تحميل بطاقات الفاكشنات
function loadFactions() {
    const grid = document.getElementById('factionsGrid');
    grid.innerHTML = '';
    
    factions.forEach(faction => {
        const card = document.createElement('div');
        card.className = 'faction-card';
        card.style.borderColor = faction.color;
        card.setAttribute('data-faction', faction.id);
        card.innerHTML = `
            <i class="${faction.icon}" style="color: ${faction.color}"></i>
            <h3>${faction.name}</h3>
            <p>${faction.description}</p>
        `;
        
        card.addEventListener('click', () => selectFaction(faction));
        grid.appendChild(card);
        requestAnimationFrame(() => card.classList.add('visible'));
    });
}

// اختيار فاكشن
function selectFaction(faction) {
    currentFaction = faction;
    document.getElementById('selectedFactionName').textContent = faction.name;
    document.getElementById('factionsGrid').parentElement.style.display = 'none';
    const applySection = document.getElementById('applySection');
    applySection.style.display = 'block';
    applySection.classList.add('open');
    document.getElementById('resultMessage').style.display = 'none';
    
    loadFormFields(faction);
}

// تحميل حقول النموذج حسب الفاكشن
function loadFormFields(faction) {
    const formFields = document.getElementById('formFields');
    formFields.innerHTML = '';
    
    faction.questions.forEach(question => {
        const fieldGroup = document.createElement('div');
        fieldGroup.className = 'form-group';
        
        let label = document.createElement('label');
        label.setAttribute('for', question.id);
        label.innerHTML = `<i class="fas fa-question-circle"></i> ${question.label} <span class="required">*</span>`;
        
        let input;
        
        switch (question.type) {
            case 'textarea':
                input = document.createElement('textarea');
                input.id = question.id;
                input.name = question.id;
                input.required = question.required;
                input.placeholder = `أدخل ${question.label}...`;
                break;
                
            case 'select':
                input = document.createElement('select');
                input.id = question.id;
                input.name = question.id;
                input.required = question.required;
                
                question.options.forEach(option => {
                    const opt = document.createElement('option');
                    opt.value = option;
                    opt.textContent = option;
                    input.appendChild(opt);
                });
                break;
                
            case 'number':
                input = document.createElement('input');
                input.type = 'number';
                input.id = question.id;
                input.name = question.id;
                input.required = question.required;
                input.min = question.min || 0;
                input.placeholder = `أدخل ${question.label}...`;
                break;
                
            case 'checkbox':
                fieldGroup.className = 'form-group checkbox-group';
                
                const checkboxLabel = document.createElement('label');
                checkboxLabel.className = 'checkbox-label';
                
                input = document.createElement('input');
                input.type = 'checkbox';
                input.id = question.id;
                input.name = question.id;
                input.required = question.required;
                
                const span = document.createElement('span');
                span.className = 'checkmark';
                span.textContent = question.label;
                
                checkboxLabel.appendChild(input);
                checkboxLabel.appendChild(span);
                fieldGroup.appendChild(checkboxLabel);
                break;
                
            default:
                input = document.createElement('input');
                input.type = 'text';
                input.id = question.id;
                input.name = question.id;
                input.required = question.required;
                input.placeholder = `أدخل ${question.label}...`;
        }
        
        if (question.type !== 'checkbox') {
            fieldGroup.appendChild(label);
            fieldGroup.appendChild(input);
        }
        
        formFields.appendChild(fieldGroup);
    });
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // إغلاق نموذج التقديم والعودة للفاكشنات
    document.getElementById('closeApply').addEventListener('click', function() {
        const applySection = document.getElementById('applySection');
        applySection.style.display = 'none';
        applySection.classList.remove('open');
        document.getElementById('factionsGrid').parentElement.style.display = 'block';
        document.getElementById('resultMessage').style.display = 'none';
        currentFaction = null;
    });

    // زر القوانين في الشعار
    const bannerRulesBtn = document.getElementById('bannerRulesBtn');
    if (bannerRulesBtn) {
        bannerRulesBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (window.Rules && typeof window.Rules.open === 'function') {
                window.Rules.open();
            }
        });
    }
    
    // إرسال النموذج
    document.getElementById('applyForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!currentFaction) {
            alert('الرجاء اختيار فاكشن أولاً');
            return;
        }
        
        // تجميع بيانات النموذج
        const formData = {};
        const formElements = this.elements;
        
        for (let element of formElements) {
            if (element.id && element.type !== 'checkbox') {
                formData[element.id] = element.value;
            } else if (element.type === 'checkbox' && element.id) {
                formData[element.id] = element.checked ? 'مؤكد' : '';
            }
        }
        
        // إضافة معلومات إضافية
        formData.discordId = document.getElementById('discordId').value;
        formData.submissionDate = document.getElementById('submissionDate').value;
        formData.submissionTime = document.getElementById('submissionTime').value;
        
        // التحقق من صحة النموذج
        const validation = await validateForm(formData, currentFaction);
        
        if (!validation.isValid) {
            let errorMessage = 'حدثت الأخطاء التالية:\n';
            validation.errors.forEach(error => {
                errorMessage += `• ${error}\n`;
            });
            alert(errorMessage);
            return;
        }
        
        // تعطيل زر الإرسال
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإرسال...';
        
        // جمع معلومات الجهاز
        const deviceInfo = {
            device: document.getElementById('deviceInfo').value,
            browser: document.getElementById('browserInfo').value,
            os: document.getElementById('osInfo').value
        };
        
        // إرسال إلى الويبهوك
        const success = await sendToDiscordWebhook(currentFaction, formData, deviceInfo);
        
        if (success) {
            // تسجيل التقديم
            recordSubmission(formData.discordId, currentFaction.id);
            
            showResult(
                'تم استلام تقديمك بنجاح',
                `تقديمك لفاكشن ${currentFaction.name} قيد المراجعة`,
                'success'
            );
        }
        
        // إعادة تفعيل زر الإرسال
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> إرسال التقديم';
    });
}

// توليد جزيئات خلفية
function generateParticles() {
    const particlesContainer = document.querySelector('.particles');
    if (!particlesContainer) return;
    
    for (let i = 0; i < 50; i++) {
        const particle = document.createElement('div');
        particle.style.position = 'absolute';
        particle.style.width = Math.random() * 5 + 'px';
        particle.style.height = particle.style.width;
        particle.style.background = `rgba(255, ${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 0.5})`;
        particle.style.borderRadius = '50%';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animation = `pulse ${Math.random() * 5 + 3}s ease-in-out infinite`;
        particle.style.animationDelay = Math.random() * 5 + 's';
        particlesContainer.appendChild(particle);
    }
}

// دالة showResult معرفة هنا أيضاً للاستخدام المحلي
function showResult(title, message, type = 'success') {
    const resultDiv = document.getElementById('resultMessage');
    const applySection = document.getElementById('applySection');
    const factionsSection = document.querySelector('.factions-section');
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    
    resultDiv.innerHTML = `
        <div class="result-message ${type}">
            <i class="fas ${icon}"></i>
            <h2>${title}</h2>
            <p>${message}</p>
            <p>سيتم الرد خلال 24-48 ساعة</p>
            <p>يرجى عدم إعادة التقديم</p>
            <button class="back-btn" onclick="location.reload()">
                <i class="fas fa-home"></i> العودة للصفحة الرئيسية
            </button>
        </div>
    `;
    
    resultDiv.style.display = 'block';
    applySection.style.display = 'none';
    factionsSection.style.display = 'none';
}
