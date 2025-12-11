// إعداد Firebase
console.log("Admin script loaded");

// تهيئة لوحة التحكم
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM loaded, initializing admin panel");
    
    // التحقق من Firebase
    if (!firebase.apps.length) {
        console.error("Firebase not initialized!");
        alert("خطأ: Firebase غير مهيأ. تحقق من إعداداتك.");
        return;
    }
    
    if (!db) {
        console.error("Firestore not available!");
        alert("خطأ: قاعدة البيانات غير متاحة.");
        return;
    }
    
    console.log("Firebase initialized successfully");
    
    // تبديل الأقسام
    setupSectionNavigation();
    
    // تحميل البيانات الأولية
    loadDashboardData();
    loadProducts();
    loadComplaints();
    loadAppointments();
    
    // إعداد نموذج إضافة منتج
    setupProductForm();
    
    // إعداد البحث
    setupSearch();
    
    // إعداد الفلاتر
    setupFilters();
    
    // إعداد نافذة التعديل
    setupModal();
    
    console.log("Admin panel initialized");
});

// دالة إضافة منتج مبسطة وموثوقة
async function addProductSimple(productData) {
    try {
        console.log("Attempting to add product:", productData);
        
        // إضافة timestamp
        productData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        productData.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        
        // إضافة المنتج
        const docRef = await db.collection('products').add(productData);
        console.log("Product added successfully with ID:", docRef.id);
        
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error("Error in addProductSimple:", error);
        return { success: false, error: error.message };
    }
}

// إعداد نموذج إضافة منتج (نسخة موثوقة)
function setupProductForm() {
    const productForm = document.getElementById('newProductForm');
    if (!productForm) {
        console.error("Product form not found!");
        return;
    }
    
    console.log("Setting up product form...");
    
    // معاينة الصورة
    const imageInput = document.getElementById('productImage');
    const imagePreview = document.getElementById('imagePreview');
    
    if (imageInput && imagePreview) {
        imageInput.addEventListener('change', function() {
            const file = this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    imagePreview.innerHTML = `<img src="${e.target.result}" alt="معاينة" style="max-width:200px;">`;
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    // إرسال النموذج
    productForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log("Form submission started");
        
        // جمع البيانات
        const productData = {
            name: document.getElementById('productName').value.trim(),
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            stock: parseInt(document.getElementById('productStock').value),
            description: document.getElementById('productDescription').value.trim(),
            featured: document.getElementById('productFeatured').checked
        };
        
        // التحقق من البيانات
        if (!productData.name || !productData.category || 
            isNaN(productData.price) || isNaN(productData.stock)) {
            alert("يرجى ملء جميع الحقول المطلوبة بشكل صحيح");
            return;
        }
        
        // صورة افتراضية حسب الفئة
        const categoryImages = imageInput ? {
            'computers': 'https://via.placeholder.com/400x300/3498db/ffffff?text=Computer+Product',
            'accessories': 'https://via.placeholder.com/400x300/e67e22/ffffff?text=Accessory+Product',
            'cameras': 'https://via.placeholder.com/400x300/9b59b6/ffffff?text=Camera+Product'
        } : {};
        
        productData.image = imageInput && imageInput.files[0] ?
            URL.createObjectURL(imageInput.files[0]) :
            categoryImages[productData.category] || 'https://via.placeholder.com/400x300?text=No+Image';
        
        // عرض رسالة تحميل
        const submitBtn = productForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "جاري الإضافة...";
        submitBtn.disabled = true;
        
        try {
            // إضافة المنتج
            const result = await addProductSimple(productData);
            
            if (result.success) {
                alert("✅ تمت إضافة المنتج بنجاح!");
                productForm.reset();
                
                if (imagePreview) {
                    imagePreview.innerHTML = '<p>لم يتم اختيار صورة</p>';
                }
                
                // تحديث البيانات
                loadProducts();
                loadDashboardData();
                
                // العودة لقائمة المنتجات
                const productsLink = document.querySelector('[data-section="products"]');
                if (productsLink) {
                    productsLink.click();
                }
            } else {
                alert(`❌ خطأ: ${result.error}`);
            }
        } catch (error) {
            console.error("Form submission error:", error);
            alert(`❌ حدث خطأ غير متوقع: ${error.message}`);
        } finally {
            // استعادة زر الإرسال
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
    
    console.log("Product form setup complete");
}

// تبديل الأقسام
function setupSectionNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-menu a');
    const sections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // إزالة النشاط من جميع الروابط
            navLinks.forEach(l => l.classList.remove('active'));
            
            // إضافة النشاط للرابط المختار
            this.classList.add('active');
            
            // إخفاء جميع الأقسام
            sections.forEach(section => section.classList.remove('active'));
            
            // إظهار القسم المختار
            const sectionId = this.getAttribute('data-section');
            const activeSection = document.getElementById(sectionId);
            if (activeSection) {
                activeSection.classList.add('active');
                
                // تحديث عنوان الصفحة
                const titleElement = document.getElementById('sectionTitle');
                if (titleElement) {
                    titleElement.textContent = this.querySelector('span') ? 
                        this.textContent.replace(this.querySelector('span').textContent, '').trim() : 
                        this.textContent.trim();
                }
            }
        });
    });
}

// تحميل بيانات لوحة التحكم
async function loadDashboardData() {
    try {
        // إجمالي المنتجات
        const productsSnapshot = await db.collection('products').get();
        const totalProducts = document.getElementById('totalProducts');
        if (totalProducts) totalProducts.textContent = productsSnapshot.size;
        
        // الشكاوى الجديدة
        const complaintsSnapshot = await db.collection('complaints')
            .where('status', '==', 'new')
            .get();
        const newComplaints = document.getElementById('newComplaints');
        if (newComplaints) newComplaints.textContent = complaintsSnapshot.size;
        
        // تحديث badge الشكاوى
        const complaintsBadge = document.getElementById('complaintsBadge');
        if (complaintsBadge) complaintsBadge.textContent = complaintsSnapshot.size;
        
        // المواعيد القادمة
        const today = new Date().toISOString().split('T')[0];
        const appointmentsSnapshot = await db.collection('appointments')
            .where('date', '>=', today)
            .where('status', '==', 'pending')
            .get();
        const upcomingAppointments = document.getElementById('upcomingAppointments');
        if (upcomingAppointments) upcomingAppointments.textContent = appointmentsSnapshot.size;
        
        // تحديث badge المواعيد
        const appointmentsBadge = document.getElementById('appointmentsBadge');
        if (appointmentsBadge) appointmentsBadge.textContent = appointmentsSnapshot.size;
        
        // الفئة الأكثر توفراً
        const categories = {
            'computers': 0,
            'accessories': 0,
            'cameras': 0
        };
        
        productsSnapshot.forEach(doc => {
            const product = doc.data();
            if (categories[product.category] !== undefined) {
                categories[product.category]++;
            }
        });
        
        let topCategory = '';
        let maxCount = 0;
        
        for (const [category, count] of Object.entries(categories)) {
            if (count > maxCount) {
                maxCount = count;
                topCategory = getCategoryName(category);
            }
        }
        
        const topCategoryElement = document.getElementById('topCategory');
        if (topCategoryElement && topCategory) {
            topCategoryElement.textContent = topCategory;
        }
        
        // تحميل النشاطات الأخيرة
        loadRecentActivity();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// تحميل النشاطات الأخيرة
async function loadRecentActivity() {
    const activityList = document.getElementById('recentActivity');
    if (!activityList) return;
    
    try {
        // الحصول على آخر 5 منتجات مضافة
        const productsSnapshot = await db.collection('products')
            .orderBy('createdAt', 'desc')
            .limit(5)
            .get();
        
        activityList.innerHTML = '';
        
        if (productsSnapshot.empty) {
            activityList.innerHTML = '<p>لا توجد نشاطات حديثة</p>';
            return;
        }
        
        productsSnapshot.forEach(doc => {
            const product = doc.data();
            const activityItem = document.createElement('div');
            activityItem.className = 'activity-item';
            
            const timeAgo = product.createdAt ? 
                getTimeAgo(product.createdAt.toDate()) : 'قبل فترة';
            
            activityItem.innerHTML = `
                <div class="activity-icon">
                    <i class="fas fa-box"></i>
                </div>
                <div class="activity-info">
                    <h4>تمت إضافة منتج جديد</h4>
                    <p>${product.name}</p>
                </div>
                <div class="activity-time">${timeAgo}</div>
            `;
            
            activityList.appendChild(activityItem);
        });
        
    } catch (error) {
        console.error('Error loading recent activity:', error);
        activityList.innerHTML = '<p>حدث خطأ في تحميل النشاطات</p>';
    }
}

// تحويل الوقت إلى صيغة "منذ"
function getTimeAgo(date) {
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) {
        return `قبل ${Math.floor(interval)} سنوات`;
    }
    
    interval = seconds / 2592000;
    if (interval > 1) {
        return `قبل ${Math.floor(interval)} أشهر`;
    }
    
    interval = seconds / 86400;
    if (interval > 1) {
        return `قبل ${Math.floor(interval)} أيام`;
    }
    
    interval = seconds / 3600;
    if (interval > 1) {
        return `قبل ${Math.floor(interval)} ساعات`;
    }
    
    interval = seconds / 60;
    if (interval > 1) {
        return `قبل ${Math.floor(interval)} دقائق`;
    }
    
    return `قبل ${Math.floor(seconds)} ثواني`;
}

// تحميل المنتجات
async function loadProducts() {
    const tableBody = document.getElementById('productsTableBody');
    if (!tableBody) return;
    
    try {
        const snapshot = await db.collection('products').get();
        
        tableBody.innerHTML = '';
        
        if (snapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center;">لا توجد منتجات</td>
                </tr>
            `;
            return;
        }
        
        snapshot.forEach(doc => {
            const product = doc.data();
            product.id = doc.id;
            
            const row = document.createElement('tr');
            
            row.innerHTML = `
                <td>
                    <img src="${product.image || 'https://via.placeholder.com/60x60?text=No+Image'}" 
                         alt="${product.name}" class="product-image">
                </td>
                <td>${product.name}</td>
                <td><span class="category-badge ${getCategoryClass(product.category)}">${getCategoryName(product.category)}</span></td>
                <td>$${product.price || 0}</td>
                <td>${product.stock || 0}</td>
                <td>
                    ${product.featured ? 
                        '<i class="fas fa-star featured-badge" title="مميز"></i>' : 
                        '<i class="far fa-star" title="غير مميز"></i>'}
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-edit" data-id="${product.id}">تعديل</button>
                        <button class="btn-delete" data-id="${product.id}">حذف</button>
                    </div>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        document.querySelectorAll('.btn-edit').forEach(button => {
            button.addEventListener('click', function() {
                const productId = this.getAttribute('data-id');
                openEditModal(productId);
            });
        });
        
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', function() {
                const productId = this.getAttribute('data-id');
                if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
                    deleteProduct(productId);
                }
            });
        });
        
    } catch (error) {
        console.error('Error loading products:', error);
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: red;">حدث خطأ في تحميل المنتجات</td>
            </tr>
        `;
    }
}

// حذف منتج
async function deleteProduct(productId) {
    try {
        await db.collection('products').doc(productId).delete();
        alert('تم حذف المنتج بنجاح');
        loadProducts();
        loadDashboardData();
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('حدث خطأ في حذف المنتج');
    }
}

// إعداد البحث
function setupSearch() {
    const searchInput = document.getElementById('productSearch');
    const searchButton = document.querySelector('.search-btn');
    
    if (searchInput && searchButton) {
        const performSearch = async () => {
            const searchTerm = searchInput.value.toLowerCase();
            const tableBody = document.getElementById('productsTableBody');
            
            if (!tableBody) return;
            
            try {
                const snapshot = await db.collection('products').get();
                
                tableBody.innerHTML = '';
                let foundProducts = false;
                
                snapshot.forEach(doc => {
                    const product = doc.data();
                    product.id = doc.id;
                    
                    if (product.name.toLowerCase().includes(searchTerm) || 
                        (product.description && product.description.toLowerCase().includes(searchTerm))) {
                        
                        foundProducts = true;
                        
                        const row = document.createElement('tr');
                        
                        row.innerHTML = `
                            <td>
                                <img src="${product.image || 'https://via.placeholder.com/60x60?text=No+Image'}" 
                                     alt="${product.name}" class="product-image">
                            </td>
                            <td>${product.name}</td>
                            <td><span class="category-badge ${getCategoryClass(product.category)}">${getCategoryName(product.category)}</span></td>
                            <td>$${product.price || 0}</td>
                            <td>${product.stock || 0}</td>
                            <td>
                                ${product.featured ? 
                                    '<i class="fas fa-star featured-badge" title="مميز"></i>' : 
                                    '<i class="far fa-star" title="غير مميز"></i>'}
                            </td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn-edit" data-id="${product.id}">تعديل</button>
                                    <button class="btn-delete" data-id="${product.id}">حذف</button>
                                </div>
                            </td>
                        `;
                        
                        tableBody.appendChild(row);
                    }
                });
                
                if (!foundProducts) {
                    tableBody.innerHTML = `
                        <tr>
                            <td colspan="7" style="text-align: center;">لا توجد نتائج للبحث</td>
                        </tr>
                    `;
                }
                
                // إعادة إضافة أحداث للأزرار
                document.querySelectorAll('.btn-edit').forEach(button => {
                    button.addEventListener('click', function() {
                        const productId = this.getAttribute('data-id');
                        openEditModal(productId);
                    });
                });
                
                document.querySelectorAll('.btn-delete').forEach(button => {
                    button.addEventListener('click', function() {
                        const productId = this.getAttribute('data-id');
                        if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
                            deleteProduct(productId);
                        }
                    });
                });
                
            } catch (error) {
                console.error('Error searching products:', error);
            }
        };
        
        searchButton.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

// فتح نافذة تعديل المنتج
async function openEditModal(productId) {
    try {
        const doc = await db.collection('products').doc(productId).get();
        
        if (!doc.exists) {
            alert('المنتج غير موجود');
            return;
        }
        
        const product = doc.data();
        
        // تعبئة الحقول
        document.getElementById('editProductId').value = productId;
        document.getElementById('editProductName').value = product.name || '';
        document.getElementById('editProductPrice').value = product.price || 0;
        document.getElementById('editProductStock').value = product.stock || 0;
        
        // عرض النافذة
        document.getElementById('editModal').classList.add('active');
        
    } catch (error) {
        console.error('Error loading product for edit:', error);
        alert('حدث خطأ في تحميل بيانات المنتج');
    }
}

// إعداد نافذة التعديل
function setupModal() {
    const modal = document.getElementById('editModal');
    const closeButtons = document.querySelectorAll('.close');
    const editForm = document.getElementById('editProductForm');
    
    if (!modal || !editForm) return;
    
    // إغلاق النافذة
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            modal.classList.remove('active');
        });
    });
    
    // إغلاق النافذة بالنقر خارجها
    window.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
    
    // تحديث المنتج
    editForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const productId = document.getElementById('editProductId').value;
        const name = document.getElementById('editProductName').value;
        const price = parseFloat(document.getElementById('editProductPrice').value);
        const stock = parseInt(document.getElementById('editProductStock').value);
        
        if (!name || !price || !stock) {
            alert('يرجى ملء جميع الحقول');
            return;
        }
        
        try {
            await db.collection('products').doc(productId).update({
                name: name,
                price: price,
                stock: stock,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            alert('تم تحديث المنتج بنجاح');
            modal.classList.remove('active');
            loadProducts();
            loadDashboardData();
            
        } catch (error) {
            console.error('Error updating product:', error);
            alert('حدث خطأ في تحديث المنتج');
        }
    });
}

// تحميل الشكاوى
async function loadComplaints(filter = 'all') {
    const complaintsList = document.getElementById('complaintsList');
    if (!complaintsList) return;
    
    try {
        let query = db.collection('complaints').orderBy('createdAt', 'desc');
        
        if (filter !== 'all') {
            query = query.where('status', '==', filter);
        }
        
        const snapshot = await query.get();
        
        complaintsList.innerHTML = '';
        
        if (snapshot.empty) {
            complaintsList.innerHTML = '<p>لا توجد شكاوى</p>';
            return;
        }
        
        snapshot.forEach(doc => {
            const complaint = doc.data();
            complaint.id = doc.id;
            
            const complaintCard = createComplaintCard(complaint);
            complaintsList.appendChild(complaintCard);
        });
        
    } catch (error) {
        console.error('Error loading complaints:', error);
        complaintsList.innerHTML = '<p>حدث خطأ في تحميل الشكاوى</p>';
    }
}

// إنشاء بطاقة شكوى
function createComplaintCard(complaint) {
    const card = document.createElement('div');
    card.className = 'complaint-card';
    
    const timeAgo = complaint.createdAt ? 
        getTimeAgo(complaint.createdAt.toDate()) : 'قبل فترة';
    
    card.innerHTML = `
        <div class="complaint-header">
            <div class="complaint-info">
                <h3>${complaint.name}</h3>
                <p>${complaint.email}</p>
            </div>
            <span class="status-badge status-${complaint.status || 'new'}">
                ${complaint.status === 'new' ? 'جديدة' : 
                  complaint.status === 'replied' ? 'تم الرد' : complaint.status}
            </span>
        </div>
        <div class="complaint-body">
            <p>${complaint.complaint}</p>
            <small>${timeAgo}</small>
        </div>
        ${complaint.status === 'new' ? `
            <div class="complaint-actions">
                <button class="btn-reply" data-id="${complaint.id}">تم الرد</button>
            </div>
        ` : ''}
    `;
    
    // إضافة حدث للزر
    const replyButton = card.querySelector('.btn-reply');
    if (replyButton) {
        replyButton.addEventListener('click', function() {
            markComplaintReplied(complaint.id);
        });
    }
    
    return card;
}

// وضع علامة تم الرد على الشكوى
async function markComplaintReplied(complaintId) {
    try {
        await db.collection('complaints').doc(complaintId).update({
            status: 'replied',
            repliedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        alert('تم وضع علامة تم الرد على الشكوى');
        loadComplaints();
        loadDashboardData();
        
    } catch (error) {
        console.error('Error marking complaint as replied:', error);
        alert('حدث خطأ في تحديث حالة الشكوى');
    }
}

// تحميل المواعيد
async function loadAppointments(filter = 'all') {
    const appointmentsList = document.getElementById('appointmentsList');
    if (!appointmentsList) return;
    
    try {
        let query = db.collection('appointments').orderBy('date', 'desc');
        
        if (filter !== 'all') {
            query = query.where('status', '==', filter);
        }
        
        const snapshot = await query.get();
        
        appointmentsList.innerHTML = '';
        
        if (snapshot.empty) {
            appointmentsList.innerHTML = '<p>لا توجد مواعيد</p>';
            return;
        }
        
        snapshot.forEach(doc => {
            const appointment = doc.data();
            appointment.id = doc.id;
            
            const appointmentCard = createAppointmentCard(appointment);
            appointmentsList.appendChild(appointmentCard);
        });
        
    } catch (error) {
        console.error('Error loading appointments:', error);
        appointmentsList.innerHTML = '<p>حدث خطأ في تحميل المواعيد</p>';
    }
}

// إنشاء بطاقة موعد
function createAppointmentCard(appointment) {
    const card = document.createElement('div');
    card.className = 'appointment-card';
    
    const purposeText = {
        'computer_consultation': 'استشارة لشراء كمبيوتر',
        'technical_support': 'دعم فني',
        'security_system': 'تثبيت نظام أمني',
        'other': 'أخرى'
    }[appointment.purpose] || appointment.purpose;
    
    card.innerHTML = `
        <div class="appointment-header">
            <div class="appointment-info">
                <h3>${appointment.name}</h3>
                <p>${appointment.date} - ${appointment.time}</p>
                <p>${appointment.phone} - ${appointment.email}</p>
                <p><strong>الغرض:</strong> ${purposeText}</p>
            </div>
            <span class="status-badge status-${appointment.status || 'pending'}">
                ${appointment.status === 'pending' ? 'قيد الانتظار' : 
                  appointment.status === 'confirmed' ? 'مؤكدة' : 
                  appointment.status === 'cancelled' ? 'ملغاة' : appointment.status}
            </span>
        </div>
        <div class="appointment-body">
            <p>${appointment.purpose === 'other' && appointment.notes ? appointment.notes : ''}</p>
        </div>
        ${appointment.status === 'pending' ? `
            <div class="appointment-actions">
                <button class="btn-confirm" data-id="${appointment.id}">تأكيد</button>
                <button class="btn-cancel" data-id="${appointment.id}">إلغاء</button>
            </div>
        ` : ''}
    `;
    
    // إضافة أحداث للأزرار
    const confirmButton = card.querySelector('.btn-confirm');
    const cancelButton = card.querySelector('.btn-cancel');
    
    if (confirmButton) {
        confirmButton.addEventListener('click', function() {
            updateAppointmentStatus(appointment.id, 'confirmed');
        });
    }
    
    if (cancelButton) {
        cancelButton.addEventListener('click', function() {
            updateAppointmentStatus(appointment.id, 'cancelled');
        });
    }
    
    return card;
}

// تحديث حالة الموعد
async function updateAppointmentStatus(appointmentId, status) {
    const statusText = {
        'confirmed': 'تأكيد',
        'cancelled': 'إلغاء'
    }[status] || status;
    
    if (confirm(`هل تريد ${statusText} هذا الموعد؟`)) {
        try {
            await db.collection('appointments').doc(appointmentId).update({
                status: status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            alert(`تم ${statusText} الموعد بنجاح`);
            loadAppointments();
            loadDashboardData();
            
        } catch (error) {
            console.error(`Error ${status}ing appointment:`, error);
            alert(`حدث خطأ في ${statusText} الموعد`);
        }
    }
}

// إعداد الفلاتر
function setupFilters() {
    const complaintFilter = document.getElementById('complaintFilter');
    const appointmentFilter = document.getElementById('appointmentFilter');
    
    if (complaintFilter) {
        complaintFilter.addEventListener('change', function() {
            loadComplaints(this.value);
        });
    }
    
    if (appointmentFilter) {
        appointmentFilter.addEventListener('change', function() {
            loadAppointments(this.value);
        });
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