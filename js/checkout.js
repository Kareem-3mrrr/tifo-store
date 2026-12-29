const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ar-EG').format(amount) + ' ج.م';
};

document.addEventListener('DOMContentLoaded', () => {
    const cart = JSON.parse(localStorage.getItem('tifostore_cart') || '[]');
    const form = document.getElementById('checkout-form');
    const previewContainer = document.getElementById('checkout-items-preview');
    const subtotalEl = document.getElementById('checkout-subtotal');
    const shippingEl = document.getElementById('checkout-shipping');
    const totalEl = document.getElementById('checkout-total');
    const citySelect = document.getElementById('city');
    const submitBtn = document.getElementById('submit-order');

    if (cart.length === 0 && form) {
        document.querySelector('.checkout-layout').innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; padding: 80px 20px; border: 1px dashed var(--border); text-align: center;">
                <i class="fa-solid fa-bag-shopping empty-icon" style="font-size: 60px; color: var(--border); margin-bottom: 20px;"></i>
                <h2>لا يمكنك إتمام الطلب</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px;">سلة المشتريات الخاصة بك فارغة حالياً.</p>
                <a href="shop.html" class="btn btn-primary mt-3">العودة للتسوق</a>
            </div>
        `;
        return;
    }

    if (previewContainer) {
        previewContainer.innerHTML = cart.map(item => `
            <div style="display: flex; gap: 15px; margin-bottom: 16px; align-items: center; border-bottom: 1px solid var(--border); padding-bottom: 10px;">
                <div style="width: 55px; height: 55px; background: var(--bg-soft); border-radius: 8px; overflow: hidden; display: flex; align-items: center; justify-content: center; border: 1px solid var(--border);">
                    <img src="${item.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover;">
                </div>
                <div style="flex: 1;">
                    <h4 style="font-size: 14px; margin-bottom: 4px; color: var(--text);">${item.name}</h4>
                    <p style="font-size: 12px; color: var(--text-muted);">الكمية: ${item.qty} | المقاس: <strong style="color: var(--text);">${item.size}</strong></p>
                </div>
                <div style="font-weight: 700; font-size: 14px; color: var(--accent-dark);">
                    ${formatCurrency(item.price * item.qty)}
                </div>
            </div>
        `).join('');
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    const updateTotals = () => {
        const city = citySelect ? citySelect.value : '';
        let shippingCost = 0;

        if (city) {
            if (city === 'cairo' || city === 'giza') shippingCost = 50;
            else if (city === 'alexandria' || city === 'qalyubia') shippingCost = 60;
            else shippingCost = 80;
        }

        if (subtotal >= 1000) shippingCost = 0;

        const finalTotal = subtotal + shippingCost;

        if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
        if (shippingEl) {
            if (shippingCost === 0 && city !== '') {
                shippingEl.innerHTML = '<span class="text-success" style="font-weight: 700;">مجاني</span>';
            } else if (city === '') {
                shippingEl.textContent = 'يحدد لاحقاً';
            } else {
                shippingEl.textContent = formatCurrency(shippingCost);
            }
        }
        if (totalEl) totalEl.textContent = formatCurrency(finalTotal);
        return finalTotal;
    };

    if (citySelect) citySelect.addEventListener('change', updateTotals);
    updateTotals();

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (cart.length === 0) return;

            const name = document.getElementById('name').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const cityText = citySelect.options[citySelect.selectedIndex].text;
            const address = document.getElementById('address').value.trim();
            const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
            const total = updateTotals();
            const orderNum = 'TF-' + Math.floor(100000 + Math.random() * 900000);

            const originalBtnText = submitBtn.innerHTML;
            submitBtn.innerHTML = 'جاري معالجة الطلب... <i class="fa-solid fa-spinner fa-spin"></i>';
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.8';

            // 1. حفظ الطلب في Supabase
            const orderPayload = {
                customer_name: name,
                phone: phone,
                governorate: cityText,
                address: address,
                payment_method: paymentMethod,
                items: cart,
                total_price: total,
                status: 'pending'
            };

            const dbResult = await saveOrderToDB(orderPayload);

            // 2. إرسال إشعار على Formspree (نسخة احتياطية)
            const FORMSPREE_URL = "https://formspree.io/f/myeyvrkz";
            const emailData = {
                "رقم الطلب": orderNum,
                "اسم العميل": name,
                "رقم الهاتف": phone,
                "المحافظة": cityText,
                "العنوان بالتفصيل": address,
                "طريقة الدفع": paymentMethod === 'instapay' ? 'إنستاباي' : paymentMethod === 'vodafone' ? 'فودافون كاش' : 'الدفع عند الاستلام',
                "الإجمالي المطلوب": formatCurrency(total),
                "تفاصيل المنتجات": cart.map(item => `${item.name} (مقاس: ${item.size} - كمية: ${item.qty})`).join(' | ')
            };

            try {
                await fetch(FORMSPREE_URL, {
                    method: 'POST',
                    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
                    body: JSON.stringify(emailData)
                });
            } catch (err) {
                console.warn('Formspree error:', err);
            }

            if (dbResult.success) {
                showSuccessMessage(name, orderNum, total, paymentMethod);
            } else {
                alert("حدث خطأ أثناء تسجيل الطلب، يرجى المحاولة مرة أخرى.");
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
                submitBtn.style.opacity = '1';
            }

            function showSuccessMessage(customerName, orderId, finalTotal, paymentType) {
                let paymentInstructions = '';
                const paymentNumber = "01022530725";
                const instapayAccount = "kareemamro171gmail.co@instapay";

                if (paymentType === 'instapay') {
                    paymentInstructions = `
                        <div class="payment-box" style="background: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px dashed var(--border); margin: 20px 0;">
                            <p style="margin-bottom: 10px;">يرجى تحويل مبلغ <strong>${formatCurrency(finalTotal)}</strong> إلى حساب إنستاباي التالي:</p>
                            <div style="background: #fff; padding: 15px; border-radius: 8px; text-align: center; margin-bottom: 15px; border: 1px solid var(--border);">
                                <strong style="font-size: 20px; color: #1e7d4d; letter-spacing: 1px;">${instapayAccount}</strong>
                            </div>
                            <p style="font-size: 14px; color: var(--text-muted);"><i class="fa-brands fa-whatsapp text-success"></i> أرسل لقطة شاشة للتحويل مع رقم الطلب على واتساب: <strong>${paymentNumber}</strong></p>
                        </div>
                    `;
                } else if (paymentType === 'vodafone') {
                    paymentInstructions = `
                        <div class="payment-box" style="background: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px dashed var(--border); margin: 20px 0;">
                            <p style="margin-bottom: 10px;">يرجى تحويل مبلغ <strong>${formatCurrency(finalTotal)}</strong> إلى محفظة فودافون كاش:</p>
                            <div style="background: #fff; padding: 15px; border-radius: 8px; text-align: center; margin-bottom: 15px; border: 1px solid var(--border);">
                                <strong style="font-size: 24px; color: #e60000; letter-spacing: 2px;">${paymentNumber}</strong>
                            </div>
                            <p style="font-size: 14px; color: var(--text-muted);"><i class="fa-brands fa-whatsapp text-success"></i> أرسل لقطة شاشة للتحويل مع رقم الطلب على واتساب بنفس الرقم.</p>
                        </div>
                    `;
                } else {
                    paymentInstructions = `
                        <div class="payment-box" style="background: #f0f9f4; padding: 20px; border-radius: 8px; border: 1px dashed var(--success); margin: 20px 0;">
                            <p style="margin-bottom: 10px;"><i class="fa-solid fa-truck text-success"></i> سيتم الدفع نقداً للمندوب عند الاستلام.</p>
                            <p>المبلغ المطلوب تحضيره: <strong style="font-size: 18px;">${formatCurrency(finalTotal)}</strong></p>
                        </div>
                    `;
                }

                const formWrapper = document.querySelector('.checkout-form-wrapper');
                formWrapper.innerHTML = `
                    <div class="order-message show" style="margin-top: 0;">
                        <div style="text-align: center; margin-bottom: 25px;">
                            <i class="fa-solid fa-circle-check" style="font-size: 64px; color: var(--success); margin-bottom: 15px;"></i>
                            <h2 style="color: var(--text); font-size: 28px;">تم استلام طلبك بنجاح!</h2>
                        </div>
                        <p style="font-size: 16px;">شكراً لتسوقك معنا يا <strong>${customerName}</strong>.</p>
                        <p style="font-size: 16px; margin-top: 8px;">رقم الطلب الخاص بك هو: <strong style="background: var(--bg-soft); padding: 6px 12px; border-radius: 6px; letter-spacing: 1px; border: 1px solid var(--border);">${orderId}</strong></p>
                        <hr style="border: 0; border-top: 1px solid var(--border); margin: 25px 0;">
                        <h4 style="margin-bottom: 12px; font-size: 18px;">تفاصيل التوصيل:</h4>
                        <p style="color: var(--text-muted); margin-bottom: 25px; line-height: 1.6;"><i class="fa-solid fa-location-dot" style="margin-right: 8px;"></i>${cityText} - ${address}</p>
                        ${paymentInstructions}
                        <div style="margin-top: 35px; text-align: center;">
                            <a href="index.html" class="btn btn-primary btn-lg" style="width: 100%; max-width: 300px;">العودة للرئيسية</a>
                        </div>
                    </div>
                `;

                window.scrollTo({ top: 0, behavior: 'smooth' });
                localStorage.removeItem('tifostore_cart');
                if (typeof updateCartCount === 'function') updateCartCount();
            }
        });
    }
});