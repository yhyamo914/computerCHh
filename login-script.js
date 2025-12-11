// login-script.js - إصلاح التحميل المتكرر
console.log("🔥 Login script loaded - Fixed version");

// متغير لتتبع حالة التحميل
let pageLoaded = false;

// التحقق من تسجيل الدخول الحالي - مرة واحدة فقط
function checkCurrentAuth() {
    if (pageLoaded) return; // منع التكرار
    
    const user = firebase.auth().currentUser;
    if (user) {
        console.log("👤 User already logged in:", user.email);
        
        // التحقق من أن المستخدم مسؤول قبل التحويل
        const allowedEmails = [
            'admin@computer-store.com',
            'administrator@example.com',
            // أضف بريدك هنا
            "yhyamohamedali914@gmail.com" ,
            "yhyamohamedali4@gmail.com" ,

            'test@example.com'
        ];
        
        if (allowedEmails.includes(user.email)) {
            console.log("✅ User is allowed, redirecting...");
            // استخدم setTimeout لمنع التكرار
            setTimeout(() => {
                window.location.href = "admin.html";
            }, 500);
        } else {
            console.log("⚠️ User not allowed, signing out...");
            firebase.auth().signOut();
        }
    }
}

// إعداد الصفحة - مرة واحدة فقط
document.addEventListener('DOMContentLoaded', function() {
    if (pageLoaded) return;
    pageLoaded = true;
    
    console.log("📄 Login page initialized");
    
    // التحقق من حالة المصادقة بعد تأخير قصير
    setTimeout(checkCurrentAuth, 300);
    
    // إعداد زر إظهار/إخفاء كلمة المرور
    setupPasswordToggle();
    
    // إعداد نموذج تسجيل الدخول
    setupLoginForm();
});

// إعداد تبديل كلمة المرور
function setupPasswordToggle() {
    const toggleBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    
    if (toggleBtn && passwordInput) {
        toggleBtn.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.querySelector('i').classList.toggle('fa-eye');
            this.querySelector('i').classList.toggle('fa-eye-slash');
        });
    }
}

// إعداد نموذج تسجيل الدخول
function setupLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) {
        console.error("❌ Login form not found!");
        return;
    }
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // منع إرسال متعدد
        if (this.classList.contains('submitting')) return;
        this.classList.add('submitting');
        
        // الحصول على القيم
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        // تحقق أساسي
        if (!email || !password) {
            showError("يرجى ملء جميع الحقول");
            this.classList.remove('submitting');
            return;
        }
        
        // عرض التحميل
        const loginBtn = document.getElementById('loginBtn');
        const originalText = loginBtn.innerHTML;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري تسجيل الدخول...';
        loginBtn.disabled = true;
        
        try {
            console.log("🔐 Attempting login for:", email);
            
            // تسجيل الدخول
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            console.log("✅ Login successful:", user.email);
            
            // التحقق من الصلاحيات
            const allowedEmails = [
                'admin@computer-store.com',
                'administrator@example.com',
                "yhyamohamedali914@gmail.com" ,
                "yhyamohamedali4@gmail.com" ,

                'test@example.com'
            ];
            
            if (allowedEmails.includes(user.email)) {
                // حفظ حالة الدخول
                localStorage.setItem('admin_logged_in', 'true');
                localStorage.setItem('admin_email', user.email);
                localStorage.setItem('login_time', Date.now().toString());
                
                // عرض رسالة نجاح
                showSuccess("✅ تم تسجيل الدخول بنجاح!");
                
                // الانتقال بعد تأخير قصير
                setTimeout(() => {
                    window.location.href = "admin.html";
                }, 1500);
                
            } else {
                // المستخدم غير مسموح
                await firebase.auth().signOut();
                showError("⛔ ليس لديك صلاحيات الوصول");
            }
            
        } catch (error) {
            console.error("❌ Login error:", error.code, error.message);
            handleLoginError(error);
            
        } finally {
            // إعادة تعيين الزر
            loginBtn.innerHTML = originalText;
            loginBtn.disabled = false;
            loginForm.classList.remove('submitting');
        }
    });
}

// التعامل مع أخطاء تسجيل الدخول
function handleLoginError(error) {
    let message = "حدث خطأ في تسجيل الدخول";
    
    switch(error.code) {
        case 'auth/invalid-email':
            message = "البريد الإلكتروني غير صحيح";
            break;
        case 'auth/user-disabled':
            message = "هذا الحساب معطل";
            break;
        case 'auth/user-not-found':
            message = "المستخدم غير موجود";
            break;
        case 'auth/wrong-password':
            message = "كلمة المرور غير صحيحة";
            break;
        case 'auth/too-many-requests':
            message = "تم تجاوز عدد المحاولات المسموح بها";
            break;
        default:
            message = error.message;
    }
    
    showError(`❌ ${message}`);
}

// عرض رسالة خطأ
function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
        
        setTimeout(() => {
            errorElement.classList.remove('show');
        }, 5000);
    } else {
        alert(message);
    }
}

// عرض رسالة نجاح
function showSuccess(message) {
    const successElement = document.getElementById('successMessage');
    if (successElement) {
        successElement.textContent = message;
        successElement.classList.add('show');
    }
}