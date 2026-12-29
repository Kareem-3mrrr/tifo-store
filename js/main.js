// ============ دوال مساعدة ============
const formatPrice = (price) => new Intl.NumberFormat('ar-EG').format(price) + ' ج.م';

const getCategoryName = (cat) => {
    const categories = {
        'jerseys': 'تيشيرتات أندية',
        'shoes': 'أحذية رياضية',
        'training': 'ملابس تمرين',
        'all': 'كل المنتجات'
    };
    return categories[cat] || cat;
};

// ============ إدارة سلة المشتريات ============
function getCart() {
    return JSON.parse(localStorage.getItem('tifostore_cart') || '[]');
}

function saveCart(cart) {
    localStorage.setItem('tifostore_cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((total, item) => total + item.qty, 0);
    document.querySelectorAll('#cart-count').forEach(el => {
        el.textContent = count;
        el.style.transform = 'scale(1.2)';
        setTimeout(() => el.style.transform = 'scale(1)', 200);
    });
}

// ============ عرض المنتجات من Supabase ============
async function initShop() {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1; padding: 40px;"><i class="fa-solid fa-spinner fa-spin empty-icon"></i><h2>جاري تحميل المنتجات...</h2></div>`;

    const allProducts = await fetchProductsFromDB();

    let currentCategory = 'all';
    let currentSort = 'default';

    const render = (itemsToRender) => {
        const countLabel = document.getElementById('products-count-label');
        if (countLabel) countLabel.textContent = itemsToRender.length;

        if (itemsToRender.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1; padding: 40px;"><i class="fa-solid fa-box-open empty-icon"></i><h2>لا توجد منتجات متاحة حالياً</h2></div>`;
            return;
        }

        grid.innerHTML = itemsToRender.map(p => `
            <div class="product-card">
                <div class="product-image" style="padding: 0; background: transparent;">
                    <img src="${p.image_url}" alt="${p.name}" style="width: 100%; height: 100%; object-fit: cover;">
                    <span style="position:absolute; top:12px; right:12px; background:var(--text); color:#fff; font-size:12px; padding:4px 10px; border-radius:6px; font-weight:700; z-index:2;">متوفر</span>
                </div>
                <div class="product-info-card">
                    <span class="eyebrow" style="margin-bottom:4px; font-size:11px;">${getCategoryName(p.category)}</span>
                    <h3 style="margin-bottom:8px;">${p.name}</h3>
                    <p class="price">${formatPrice(p.price)}</p>
                    <a href="product.html?id=${p.id}" class="btn btn-primary" style="margin-top:auto; width:100%;">
                        عرض التفاصيل
                    </a>
                </div>
            </div>
        `).join('');
    };

    const applyFiltersAndSort = () => {
        let filtered = [...allProducts];
        if (currentCategory !== 'all') {
            filtered = filtered.filter(p => p.category === currentCategory);
        }
        switch (currentSort) {
            case 'price-low':
                filtered.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                filtered.sort((a, b) => b.price - a.price);
                break;
            default:
                filtered.sort((a, b) => b.id - a.id);
                break;
        }
        render(filtered);
    };

    document.querySelectorAll('input[name="category"]').forEach(input => {
        input.addEventListener('change', (e) => {
            currentCategory = e.target.value;
            applyFiltersAndSort();
        });
    });

    const sortSelect = document.getElementById('sort-products');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            applyFiltersAndSort();
        });
    }

    applyFiltersAndSort();
}

document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    initShop();
});