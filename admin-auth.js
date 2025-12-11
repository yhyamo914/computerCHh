// admin-auth.js - النسخة المعدلة
console.log("🛡️ Admin auth loaded");

// التحقق من المصادقة
async function checkAdminAccess() {
  const authCheck = document.getElementById('authCheck');
  const adminContent = document.getElementById('adminContent');
  
  // إظهار شاشة التحميل
  if (authCheck) authCheck.style.display = 'block';
  if (adminContent) adminContent.style.display = 'none';
  
  try {
    console.log("🔍 Checking admin access...");
    
    // استخدم المتغيرات من window
    const auth = window.auth;
    const db = window.db;
    
    if (!auth) {
      throw new Error("نظام المصادقة غير متاح");
    }
    
    // الانتظار قليلاً لتهيئة auth
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // التحقق من وجود مستخدم مسجل
    const user = auth.currentUser;
    console.log("Current user:", user ? user.email : "No user");
    
    if (!user) {
      throw new Error("يجب تسجيل الدخول أولاً");
    }
    
    // التحقق من localStorage
    const loggedIn = localStorage.getItem('admin_logged_in');
    const loginTime = localStorage.getItem('login_time');
    
    if (!loggedIn || !loginTime) {
      throw new Error("انتهت صلاحية الجلسة");
    }
    
    // التحقق من انتهاء الجلسة (24 ساعة)
    const sessionAge = Date.now() - parseInt(loginTime);
    if (sessionAge > 24 * 60 * 60 * 1000) {
      localStorage.clear();
      await auth.signOut();
      throw new Error("انتهت صلاحية الجلسة");
    }
    
    // التحقق من أن المستخدم مسؤول (بسيط)
    const allowedEmails = [
      'admin@computer-store.com',
      'administrator@example.com',
      'test@example.com'
      // أضف بريدك هنا
    ];
    
    if (!allowedEmails.includes(user.email)) {
      // تحقق من Firestore إذا كان متاحاً
      if (db) {
        try {
          const adminDoc = await db.collection('admins').doc(user.uid).get();
          if (!adminDoc.exists) {
            throw new Error("ليس لديك صلاحيات الوصول");
          }
        } catch (error) {
          console.warn("Firestore check failed:", error);
          // إذا فشل Firestore، اسمح بالدخول مؤقتاً
          console.log("⚠️ Allowing access temporarily due to Firestore error");
        }
      }
    }
    
    console.log("✅ Admin access granted");
    
    // تحديث وقت الدخول
    localStorage.setItem('login_time', Date.now().toString());
    
    // إخفاء شاشة التحميل وإظهار المحتوى
    if (authCheck) authCheck.style.display = 'none';
    if (adminContent) adminContent.style.display = 'block';
    
    // إعداد مراقبة تسجيل الخروج
    setupAuthMonitoring(user);
    
  } catch (error) {
    console.error("❌ Admin access error:", error.message);
    redirectToLogin(error.message);
  }
}

// إعداد مراقبة المصادقة
function setupAuthMonitoring(user) {
  const auth = window.auth;
  
  if (!auth) return;
  
  // مراقبة تغيير حالة المصادقة
  auth.onAuthStateChanged((currentUser) => {
    if (!currentUser) {
      redirectToLogin("تم تسجيل الخروج");
    }
  });
  
  // إضافة زر تسجيل الخروج
  addLogoutButton(user);
}

// إضافة زر تسجيل الخروج
function addLogoutButton(user) {
  const userInfo = document.querySelector('.user-info');
  if (userInfo && !userInfo.querySelector('.logout-btn')) {
    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'logout-btn';
    logoutBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> تسجيل الخروج';
    logoutBtn.style.cssText = `
      margin-right: 15px;
      background: #e74c3c;
      color: white;
      border: none;
      padding: 8px 15px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    `;
    
    logoutBtn.addEventListener('click', async () => {
      if (confirm('هل تريد تسجيل الخروج؟')) {
        try {
          const auth = window.auth;
          if (auth) {
            await auth.signOut();
          }
          localStorage.clear();
          redirectToLogin("تم تسجيل الخروج بنجاح");
        } catch (error) {
          console.error("Logout error:", error);
        }
      }
    });
    
    userInfo.prepend(logoutBtn);
  }
}

// إعادة التوجيه إلى صفحة تسجيل الدخول
function redirectToLogin(message) {
  // حذف بيانات الجلسة
  localStorage.removeItem('admin_logged_in');
  localStorage.removeItem('admin_email');
  localStorage.removeItem('admin_uid');
  localStorage.removeItem('login_time');
  
  // التوجيه إلى صفحة تسجيل الدخول
  const encodedMessage = message ? encodeURIComponent(message) : '';
  window.location.href = `login.html${encodedMessage ? '?message=' + encodedMessage : ''}`;
}

// تشغيل التحقق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
  // الانتظار قليلاً ثم التحقق
  setTimeout(checkAdminAccess, 300);
});

// إضافة CSS لشاشة التحميل
const style = document.createElement('style');
style.textContent = `
  .auth-loading {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: white;
    z-index: 9999;
    font-family: Arial, sans-serif;
  }
  
  .spinner {
    width: 60px;
    height: 60px;
    border: 5px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    border-top-color: white;
    animation: spin 1s ease-in-out infinite;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  .auth-loading p {
    margin-top: 20px;
    font-size: 18px;
  }
`;
document.head.appendChild(style);