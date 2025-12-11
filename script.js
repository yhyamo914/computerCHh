// تهيئة القائمة المتحركة على الجوال
document.addEventListener('DOMContentLoaded', function() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
        });
    }
    
    // تحميل المنتجات المميزة في الصفحة الرئيسية
    loadFeaturedProducts();
    
    // تحميل المنتجات في صفحة المنتجات
    if (window.location.pathname.includes('products.html')) {
        loadAllProducts();
        setupFilterButtons();
    }
    
    // تهيئة نموذج الشكاوى
    if (window.location.pathname.includes('contact.html')) {
        setupComplaintForm();
    }
    
    // تهيئة نموذج حجز الموعد
    if (window.location.pathname.includes('appointment.html')) {
        setupAppointmentForm();
    }
});

// تحميل المنتجات المميزة
async function loadFeaturedProducts() {
    const featuredContainer = document.getElementById('featuredProducts');
    if (!featuredContainer) return;
    
    try {
        const snapshot = await db.collection('products')
            .where('featured', '==', true)
            .limit(6)
            .get();
        
        if (snapshot.empty) {
            featuredContainer.innerHTML = '<p>لا توجد منتجات مميزة حالياً</p>';
            return;
        }
        
        featuredContainer.innerHTML = '';
        snapshot.forEach(doc => {
            const product = doc.data();
            const productCard = createProductCard(product);
            featuredContainer.appendChild(productCard);
        });
    } catch (error) {
        console.error('Error loading featured products:', error);
        featuredContainer.innerHTML = '<p>حدث خطأ في تحميل المنتجات</p>';
    }
}

// تحميل جميع المنتجات
async function loadAllProducts(category = 'all') {
    const productsContainer = document.getElementById('allProducts');
    if (!productsContainer) return;
    
    try {
        let query = db.collection('products');
        
        if (category !== 'all') {
            query = query.where('category', '==', category);
        }
        
        const snapshot = await query.get();
        
        if (snapshot.empty) {
            productsContainer.innerHTML = '<p>لا توجد منتجات في هذا القسم</p>';
            return;
        }
        
        productsContainer.innerHTML = '';
        snapshot.forEach(doc => {
            const product = doc.data();
            product.id = doc.id;
            const productCard = createProductCard(product);
            productsContainer.appendChild(productCard);
        });
        
        // تحديث عدد المنتجات المعروضة
        updateProductCount(snapshot.size);
    } catch (error) {
        console.error('Error loading products:', error);
        productsContainer.innerHTML = '<p>حدث خطأ في تحميل المنتجات</p>';
    }
}

// إنشاء بطاقة منتج
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const categoryClass = getCategoryClass(product.category);
    
    card.innerHTML = `
        <img src="${product.image || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${product.name}" class="product-img">
        <div class="product-info">
            <h3>${product.name}</h3>
            <span class="product-category ${categoryClass}">${getCategoryName(product.category)}</span>
            <p class="product-description">${product.description || ''}</p>
            <p class="product-price">${product.price ? `$${product.price}` : 'السعر غير متوفر'}</p>
            <div class="product-meta">
                <span><i class="fas fa-box"></i> ${product.stock || 0} متوفر</span>
            </div>
        </div>
    `;
    
    return card;
}

// إعداد أزرار التصفية
function setupFilterButtons() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // إزالة النشاط من جميع الأزرار
            filterButtons.forEach(btn => btn.classList.remove('active'));
            
            // إضافة النشاط للزر المختار
            this.classList.add('active');
            
            // تحميل المنتجات حسب الفئة
            const category = this.getAttribute('data-category');
            loadAllProducts(category);
        });
    });
}

// تحديث عدد المنتجات المعروضة
function updateProductCount(count) {
    const countElement = document.getElementById('productCount');
    if (countElement) {
        countElement.textContent = `(${count})`;
    }
}

// الحصول على اسم الفئة
function getCategoryName(category) {
    const categories = {
        'computers': 'أجهزة كمبيوتر',
        'accessories': 'إكسسوارات',
        'cameras': 'كاميرات مراقبة'
    };
    
    return categories[category] || category;
}

// الحصول على كلاس CSS للفئة
function getCategoryClass(category) {
    const classes = {
        'computers': 'computer-category',
        'accessories': 'accessory-category',
        'cameras': 'camera-category'
    };
    
    return classes[category] || '';
}

// إعداد نموذج الشكاوى
function setupComplaintForm() {
    const complaintForm = document.getElementById('complaintForm');
    if (!complaintForm) return;
    
    complaintForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const complaint = document.getElementById('complaint').value;
        
        if (!name || !email || !complaint) {
            alert('يرجى ملء جميع الحقول');
            return;
        }
        
        try {
            await db.collection('complaints').add({
                name: name,
                email: email,
                complaint: complaint,
                status: 'new',
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                replied: false
            });
            
            alert('تم إرسال شكواك بنجاح. سيتم الرد عليك قريباً.');
            complaintForm.reset();
        } catch (error) {
            console.error('Error submitting complaint:', error);
            alert('حدث خطأ في إرسال الشكوى. يرجى المحاولة مرة أخرى.');
        }
    });
}

// إعداد نموذج حجز الموعد
function setupAppointmentForm() {
    const appointmentForm = document.getElementById('appointmentForm');
    if (!appointmentForm) return;
    
    // إعداد التاريخ والوقت
    const dateInput = document.getElementById('date');
    const timeInput = document.getElementById('time');
    
    // تحديد الحد الأدنى للتاريخ (اليوم)
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    
    // تحديد أوقات العمل (من 9 صباحاً إلى 5 مساءً)
    appointmentForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('appointmentName').value;
        const email = document.getElementById('appointmentEmail').value;
        const phone = document.getElementById('phone').value;
        const date = dateInput.value;
        const time = timeInput.value;
        const purpose = document.getElementById('purpose').value;
        
        if (!name || !email || !phone || !date || !time || !purpose) {
            alert('يرجى ملء جميع الحقول');
            return;
        }
        
        try {
            await db.collection('appointments').add({
                name: name,
                email: email,
                phone: phone,
                date: date,
                time: time,
                purpose: purpose,
                status: 'pending',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            alert('تم حجز الموعد بنجاح. سنتواصل معك للتأكيد.');
            appointmentForm.reset();
        } catch (error) {
            console.error('Error booking appointment:', error);
            alert('حدث خطأ في حجز الموعد. يرجى المحاولة مرة أخرى.');
        }
    });
}
// تحسينات إضافية للتصميم
document.addEventListener('DOMContentLoaded', function() {
    // تأثير شريط التنقل عند التمرير
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 100) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
    
    // تحسين القائمة المتحركة للجوال
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');
    
    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            this.querySelector('i').classList.toggle('fa-bars');
            this.querySelector('i').classList.toggle('fa-times');
        });
        
        // إغلاق القائمة عند النقر على رابط
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                menuToggle.querySelector('i').classList.add('fa-bars');
                menuToggle.querySelector('i').classList.remove('fa-times');
            });
        });
        
        // إغلاق القائمة عند النقر خارجها
        document.addEventListener('click', function(event) {
            if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) {
                navLinks.classList.remove('active');
                menuToggle.querySelector('i').classList.add('fa-bars');
                menuToggle.querySelector('i').classList.remove('fa-times');
            }
        });
    }
    
    // تأثيرات عند تمرير الماوس على البطاقات
    const cards = document.querySelectorAll('.category-card, .product-card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.zIndex = '10';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.zIndex = '1';
        });
    });
    
    // تحميل المنتجات المميزة مع تأثيرات
    loadFeaturedProductsWithEffects();
});

// دالة محسنة لتحميل المنتجات المميزة مع تأثيرات
async function loadFeaturedProductsWithEffects() {
    const featuredContainer = document.getElementById('featuredProducts');
    if (!featuredContainer) return;
    
    featuredContainer.innerHTML = `
        <div class="loading-container">
            <div class="loading-spinner"></div>
            <p>جاري تحميل المنتجات المميزة...</p>
        </div>
    `;
    
    try {
        const db = firebase.firestore();
        const snapshot = await db.collection('products')
            .where('featured', '==', true)
            .limit(6)
            .get();
        
        if (snapshot.empty) {
            // عرض رسالة بديلة
            featuredContainer.innerHTML = `
                <div class="no-products">
                    <i class="fas fa-gift"></i>
                    <h3>لا توجد منتجات مميزة حالياً</h3>
                    <p>سيتم إضافة منتجات مميزة قريباً</p>
                </div>
            `;
            return;
        }
        
        // إخفاء مؤشر التحميل
        featuredContainer.innerHTML = '';
        
        // إضافة المنتجات مع تأثيرات متتالية
        let delay = 0;
        snapshot.forEach(doc => {
            const product = doc.data();
            product.id = doc.id;
            
            setTimeout(() => {
                const productCard = createEnhancedProductCard(product);
                featuredContainer.appendChild(productCard);
                
                // تأثير الظهور
                productCard.style.opacity = '0';
                productCard.style.transform = 'translateY(20px)';
                
                setTimeout(() => {
                    productCard.style.opacity = '1';
                    productCard.style.transform = 'translateY(0)';
                    productCard.style.transition = 'all 0.5s ease';
                }, 100);
                
            }, delay);
            delay += 100; // تأخير بين كل منتج
        });
        
    } catch (error) {
        console.error('Error loading featured products:', error);
        featuredContainer.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>حدث خطأ في تحميل المنتجات</h3>
                <p>جاري إعادة المحاولة...</p>
                <button onclick="loadFeaturedProductsWithEffects()" class="btn-retry">
                    <i class="fas fa-redo"></i> إعادة المحاولة
                </button>
            </div>
        `;
    }
}

// إنشاء بطاقة منتج محسنة
function createEnhancedProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const categoryClass = getCategoryClass(product.category);
    const categoryName = getCategoryName(product.category);
    const price = product.price ? `${product.price} جنية` : 'تواصل معنا';
    const imageUrl = product.image || 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=300&fit=crop';
    const stockClass = product.stock > 0 ? 'in-stock' : 'out-of-stock';
    const stockText = product.stock > 0 ? `${product.stock} متوفر` : 'غير متوفر';
    
    // إضافة علامة "مميز" إذا كان المنتج مميزاً
    const featuredBadge = product.featured ? `
        <div class="featured-badge">
            <i class="fas fa-crown"></i>
            <span>مميز</span>
        </div>
    ` : '';
    
    card.innerHTML = `
        ${featuredBadge}
        <div class="product-image-container">
            <img src="${imageUrl}" alt="${product.name}" class="product-img"
                 onerror="this.src='https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=300&fit=crop'">
        </div>
        <div class="product-info">
            <span class="product-category ${categoryClass}">${categoryName}</span>
            <h3>${product.name}</h3>
            <p class="product-description">${product.description ? product.description.substring(0, 100) + '...' : 'لا يوجد وصف متوفر'}</p>
            <div class="product-price">
                ${price}
            </div>
            <div class="product-meta">
                <span class="product-stock ${stockClass}">
                    <i class="fas fa-box"></i>
                    ${stockText}
                </span>
                <span class="product-rating">
                    <i class="fas fa-star"></i>
                    4.5
                </span>
            </div>
        </div>
    `;
    
    // إضافة حدث النقر
    card.addEventListener('click', function() {
        // يمكنك إضافة وظيفة عرض تفاصيل المنتج
        showProductQuickView(product);
    });
    
    return card;
}

// عرض معاينة سريعة للمنتج
function showProductQuickView(product) {
    // إنشاء نافذة معاينة
    const quickView = document.createElement('div');
    quickView.className = 'quick-view-overlay';
    quickView.innerHTML = `
        <div class="quick-view-content">
            <span class="close-quick-view">&times;</span>
            <div class="quick-view-body">
                <img src="${product.image || 'https://via.placeholder.com/400x300'}" alt="${product.name}">
                <div class="quick-view-info">
                    <h3>${product.name}</h3>
                    <span class="product-category ${getCategoryClass(product.category)}">
                        ${getCategoryName(product.category)}
                    </span>
                    <p class="product-description">${product.description || 'لا يوجد وصف'}</p>
                    <div class="product-price">${product.price ? product.price + ' ريال' : 'تواصل معنا'}</div>
                    <button class="btn-view-details" onclick="window.location.href='products.html'">
                        <i class="fas fa-eye"></i> عرض التفاصيل
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(quickView);
    
    // إغلاق النافذة
    quickView.querySelector('.close-quick-view').addEventListener('click', function() {
        document.body.removeChild(quickView);
    });
    
    quickView.addEventListener('click', function(e) {
        if (e.target === quickView) {
            document.body.removeChild(quickView);
        }
    });
}

// إضافة CSS للتحسينات الجديدة
function addEnhancedStyles() {
    const style = document.createElement('style');
    style.textContent = `
        /* تحسينات إضافية */
        .loading-container {
            text-align: center;
            padding: 40px;
            grid-column: 1 / -1;
        }
        
        .loading-spinner {
            width: 50px;
            height: 50px;
            border: 5px solid #f3f3f3;
            border-top: 5px solid #3498db;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
        }
        
        .no-products, .error-message {
            text-align: center;
            padding: 60px 20px;
            grid-column: 1 / -1;
            color: #7f8c8d;
        }
        
        .no-products i, .error-message i {
            font-size: 60px;
            margin-bottom: 20px;
            color: #bdc3c7;
        }
        
        .featured-badge {
            position: absolute;
            top: 15px;
            left: 15px;
            background: linear-gradient(45deg, #f39c12, #e67e22);
            color: white;
            padding: 5px 15px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            z-index: 2;
            display: flex;
            align-items: center;
            gap: 5px;
            box-shadow: 0 4px 10px rgba(243, 156, 18, 0.3);
        }
        
        .product-image-container {
            position: relative;
            overflow: hidden;
            height: 250px;
        }
        
        .product-description {
            color: #666;
            font-size: 0.95rem;
            margin: 10px 0;
            line-height: 1.5;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            min-height: 45px;
        }
        
        .product-rating {
            color: #f39c12;
            font-weight: 600;
        }
        
        .quick-view-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            animation: fadeIn 0.3s ease;
        }
        
        .quick-view-content {
            background: white;
            border-radius: 20px;
            width: 90%;
            max-width: 800px;
            max-height: 90vh;
            overflow: hidden;
            position: relative;
            animation: slideUp 0.3s ease;
        }
        
        .close-quick-view {
            position: absolute;
            top: 15px;
            left: 15px;
            font-size: 30px;
            color: #e74c3c;
            cursor: pointer;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            background: white;
            z-index: 2;
            transition: all 0.3s ease;
        }
        
        .close-quick-view:hover {
            background: #e74c3c;
            color: white;
        }
        
        .quick-view-body {
            display: flex;
            flex-direction: column;
            padding: 40px;
        }
        
        .quick-view-body img {
            width: 100%;
            max-height: 300px;
            object-fit: cover;
            border-radius: 10px;
            margin-bottom: 20px;
        }
        
        .btn-view-details {
            background: linear-gradient(45deg, #3498db, #2980b9);
            color: white;
            border: none;
            padding: 12px 25px;
            border-radius: 25px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 10px;
            margin-top: 20px;
            transition: all 0.3s ease;
        }
        
        .btn-view-details:hover {
            transform: translateY(-3px);
            box-shadow: 0 10px 20px rgba(52, 152, 219, 0.3);
        }
        
        .btn-retry {
            background: #3498db;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 25px;
            margin-top: 20px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }
        
        .btn-retry:hover {
            background: #2980b9;
            transform: translateY(-2px);
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(50px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        @media (min-width: 768px) {
            .quick-view-body {
                flex-direction: row;
                gap: 30px;
            }
            
            .quick-view-body img {
                width: 40%;
                max-height: none;
                margin-bottom: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

// تحميل التنسيقات عند بدء التشغيل
addEnhancedStyles();