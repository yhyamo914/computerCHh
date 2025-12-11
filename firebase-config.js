// firebase-config.js - النسخة المعدلة
// إعدادات Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCXNCY1r6c2b772ZjJvA4MqVo2tC3MnK9o",
  authDomain: "store-19569.firebaseapp.com",
  projectId: "store-19569",
  storageBucket: "store-19569.firebasestorage.app",
  messagingSenderId: "1029111857238",
  appId: "1:1029111857238:web:789584d88078f23a5fbbf7",
  measurementId: "G-D4DCMW8BH0"
};

// التحقق من عدم تهيئة Firebase مسبقاً
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
  console.log("✅ Firebase initialized successfully");
}

// تصدير المتغيرات للاستخدام
window.firebaseApp = firebase.app();
window.db = firebase.firestore();
window.auth = firebase.auth();
window.storage = firebase.storage ? firebase.storage() : null;

// للاستخدام في Node.js إذا لزم الأمر
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { firebaseConfig, db: window.db, auth: window.auth, storage: window.storage };
}