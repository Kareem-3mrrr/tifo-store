const formatCurrency = (amount) => new Intl.NumberFormat('ar-EG').format(amount) + ' ج.م';

function renderCartPage() {
    const cart = JSON.parse(localStorage.getItem('tifostore_cart') || '[]');
    const container = document.getElementById('cart-container');
    const emptyMsg = document.getElementById('empty-cart-message');
    const sidebar = document.getElementById('cart-sidebar');
    
    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = '';
        emptyMsg.classList.remove('hidden');
        sidebar.style.display = 'none';
        return;
    }
    
    emptyMsg.classList.add('hidden');
    sidebar.style.display = 'block';

    container.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
            <div class="cart-item-image" style="padding:0; overflow:hidden;">
                <img src="${item.image}" style="width:100%;height:100%;object-fit:cover;">
            </div>
            <div class="cart-item-info">
                <h3>${item.name}</h3>
                <p class="text-muted">المقاس: <strong style="color:#111">${item.size}</strong></p>
                <span class="cart-price">${formatCurrency(item.price)}</span>
            </div>
            <div class="cart-item-controls">
                <button class="remove-btn" onclick="removeItem(${index})"><i class="fa-solid fa-trash"></i> حذف</button>
                <div class="qty-control">
                    <button onclick="changeQty(${index}, 1)">+</button>
                    <span>${item.qty}</span>
                    <button onclick="changeQty(${index}, -1)">−</button>
                </div>
            </div>
        </div>
    `).join('');

    const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
    document.getElementById('subtotal-price').textContent = formatCurrency(subtotal);
    document.getElementById('total-price').textContent = formatCurrency(subtotal);
}

window.changeQty = function(index, delta) {
    const cart = JSON.parse(localStorage.getItem('tifostore_cart') || '[]');
    if (cart[index].qty + delta > 0) {
        cart[index].qty += delta;
        localStorage.setItem('tifostore_cart', JSON.stringify(cart));
        updateCartCount();
        renderCartPage();
    }
};

window.removeItem = function(index) {
    const cart = JSON.parse(localStorage.getItem('tifostore_cart') || '[]');
    cart.splice(index, 1);
    localStorage.setItem('tifostore_cart', JSON.stringify(cart));
    updateCartCount();
    renderCartPage();
};

document.addEventListener('DOMContentLoaded', renderCartPage);