// --- Supabase Configuration ---
const SUPABASE_URL = 'https://hozgjykkzxrzwvgfqdtn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvemdqeWtrenhyend2Z2ZxZHRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxMTI3MzgsImV4cCI6MjA4MzY4ODczOH0.bv9rGyYvCR1WnbjpFN_CrgiuEaGIuVDOk0d8N7WizZ0';

const supabaseClient = {
    async fetchData(table, query = '') {
        try {
            let url = `${SUPABASE_URL}/rest/v1/${table}?apikey=${SUPABASE_ANON_KEY}`;
            if (query) url += `&${query}`;
            const response = await fetch(url, {
                headers: { 
                    'Content-Type': 'application/json', 
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
                }
            });
            return await response.json();
        } catch (error) {
            console.error("Supabase Error:", error);
            return [];
        }
    }
};

let currentCategoryId = new URLSearchParams(window.location.search).get('id');
let activeSubcategoryId = null; 

// --- Cart Logic (Shared Structure) ---
const Cart = {
    getCart() { 
        try {
            return JSON.parse(localStorage.getItem('wahid-cart')) || [];
        } catch (e) { return []; }
    },
    
    saveCart(items) {
        localStorage.setItem('wahid-cart', JSON.stringify(items));
        this.updateHeaderCount();
    },

    updateHeaderCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + (item.quantity || 0), 0);
        const countEl = document.getElementById('cartCount');
        if (countEl) {
            countEl.textContent = count;
        }
    }
};

// --- GLOBAL FUNCTIONS (Attached to window so HTML can see them) ---

window.adjustQty = function(id, amt) {
    const el = document.getElementById(`q-${id}`);
    if (el) {
        let current = parseInt(el.textContent) || 1;
        el.textContent = Math.max(1, current + amt);
    }
};

window.cartAction = function(id, name, price, image) {
    const qtySpan = document.getElementById(`q-${id}`);
    const qty = qtySpan ? parseInt(qtySpan.textContent) : 1;

    let cart = Cart.getCart();
    const existingItem = cart.find(item => String(item.id) === String(id));

    if (existingItem) {
        existingItem.quantity += qty;
    } else {
        cart.push({
            id: id,
            name: name,
            price: price,
            image: image,
            quantity: qty
        });
    }
    
    Cart.saveCart(cart);
    if (qtySpan) qtySpan.textContent = '1';
    console.log("Cart Updated:", Cart.getCart());
};

// --- Page Loading Logic ---

async function initPage() {
    if (!currentCategoryId) return;
    
    const [catData, subs] = await Promise.all([
        supabaseClient.fetchData('categories', `id=eq.${currentCategoryId}&select=name`),
        supabaseClient.fetchData('subcategories', `category_id=eq.${currentCategoryId}&select=id,name&order=id.asc`)
    ]);

    if (catData.length) document.getElementById('categoryTitle').textContent = catData[0].name;
    renderSidebar(subs);
    loadProducts(); 
}

function renderSidebar(subcategories) {
    const list = document.getElementById('subcategoriesList');
    if (!list) return;
    list.innerHTML = `<div class="subcategory-item active" onclick="handleSidebarClick(null, this)">All Products</div>`;

    subcategories.forEach(sub => {
        const subBtn = document.createElement('div');
        subBtn.className = 'subcategory-item';
        subBtn.textContent = sub.name;
        subBtn.onclick = (e) => handleSidebarClick(sub.id, subBtn);
        list.appendChild(subBtn);
    });
}

window.handleSidebarClick = function(subId, element) {
    activeSubcategoryId = subId;
    document.querySelectorAll('.subcategory-item').forEach(item => item.classList.remove('active'));
    element.classList.add('active');
    loadProducts();
};

async function loadProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.innerHTML = '<div>Loading...</div>';

    let query = `category_id=eq.${currentCategoryId}&select=*&order=id.asc`;
    if (activeSubcategoryId !== null) query += `&subcategory_id=eq.${activeSubcategoryId}`;

    const products = await supabaseClient.fetchData('products', query);

    grid.innerHTML = products.map(p => {
        const img = p.image_url || 'https://via.placeholder.com/300x200';
        return `
        <div class="product-card">
            <div class="image-container" onclick="window.location.href='product.html?id=${p.id}'">
                <img src="${img}" alt="${p.name}" class="product-image">
            </div>
            <div class="product-info">
                <h3 class="product-name">${p.name}</h3>
                <p class="product-price">Rs. ${parseFloat(p.price).toFixed(2)}</p>
                <div class="quantity-selector">
                    <button class="qty-btn" onclick="adjustQty('${p.id}', -1)">−</button>
                    <span id="q-${p.id}" class="qty-value">1</span>
                    <button class="qty-btn" onclick="adjustQty('${p.id}', 1)">+</button>
                </div>
                <button class="add-to-cart-btn" onclick="cartAction('${p.id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${img}')">
                    Add to Cart
                </button>
            </div>
        </div>`;
    }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    initPage();
    Cart.updateHeaderCount();
});