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
            if (!response.ok) throw new Error(`Fetch Error: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error("Supabase Error:", error);
            return [];
        }
    }
};

// --- Global State ---
let allProductsData = [];
let filteredProducts = [];
let selectedCatId = new URLSearchParams(window.location.search).get('id');

// --- 1. Initial Page Load ---
async function initProductsPage() {
    const [products, categories] = await Promise.all([
        supabaseClient.fetchData('products', 'select=*&order=id.asc'),
        supabaseClient.fetchData('categories', 'select=*&order=id.asc')
    ]);

    allProductsData = products;
    renderSidebar(categories);
    applyFilters(); 
}

// --- 2. Sidebar Logic (Fixed to stay on page) ---
function renderSidebar(categories) {
    const list = document.getElementById('categoriesList');
    if (!list) return;

    // Option for "All Products"
    const allActive = !selectedCatId || selectedCatId === 'null';
    let sidebarHTML = `
        <div class="category-block" onclick="filterByCategory(null)" 
             style="border-bottom: 1px solid #eee; padding: 15px 12px; cursor: pointer; background: ${allActive ? '#f9fafb' : 'transparent'};">
            <span style="font-weight: 700; font-size: 1rem; color: ${allActive ? '#10b981' : '#333'}; text-transform: uppercase;">
                ALL PRODUCTS
            </span>
        </div>`;

    sidebarHTML += categories.map(cat => {
        const isActive = String(selectedCatId) === String(cat.id);
        return `
        <div class="category-block" onclick="filterByCategory('${cat.id}')"
             style="border-bottom: 1px solid #eee; padding: 15px 12px; cursor: pointer; background: ${isActive ? '#f9fafb' : 'transparent'};">
            <span style="font-weight: 700; font-size: 1rem; color: ${isActive ? '#10b981' : '#333'}; text-transform: uppercase;">
                ${cat.name}
            </span>
        </div>`;
    }).join('');

    list.innerHTML = sidebarHTML;
}

// --- 3. Filtering, Search & Sorting Logic (Combined) ---
window.filterByCategory = function(id) {
    selectedCatId = id;
    // Update visual active state in sidebar
    supabaseClient.fetchData('categories', 'select=*&order=id.asc').then(renderSidebar);
    applyFilters();
};

function applyFilters() {
    let result = [...allProductsData];

    // Step A: Category Filtering
    if (selectedCatId && selectedCatId !== 'null') {
        result = result.filter(p => String(p.category_id) === String(selectedCatId));
    }

    // Step B: Search Filtering
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    if (searchTerm) {
        result = result.filter(p => p.name.toLowerCase().includes(searchTerm));
    }

    // Step C: Sorting
    const sortValue = document.getElementById('sortSelect').value;
    if (sortValue === 'price-low') {
        result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortValue === 'price-high') {
        result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else if (sortValue === 'name') {
        result.sort((a, b) => a.name.localeCompare(b.name));
    }

    filteredProducts = result;
    renderProductGrid();
}

// --- 4. Render Grid ---
function renderProductGrid() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    if (filteredProducts.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 50px;">
                <p style="font-size: 1.2rem; color: #666;">No products found.</p>
                <button onclick="resetFilters()" style="margin-top:10px; color:#10b981; border:none; background:none; cursor:pointer; text-decoration:underline;">Clear all filters</button>
            </div>`;
        return;
    }

    grid.innerHTML = filteredProducts.map(p => {
        const img = p.image_url || p.image || 'https://via.placeholder.com/300x200';
        const safeName = p.name.replace(/'/g, "\\'");
        
        return `
        <div class="product-card">
            <div class="image-container" onclick="window.location.href='product.html?id=${p.id}'">
                <img src="${img}" alt="${p.name}" class="product-image" loading="lazy">
            </div>
            <div class="product-info">
                <h3 class="product-name">${p.name}</h3>
                <p class="product-price">Rs. ${parseFloat(p.price).toFixed(2)}</p>
                
                <div class="quantity-selector">
                    <button class="qty-btn" onclick="adjustQty('${p.id}', -1)">−</button>
                    <span id="q-${p.id}" class="qty-value">1</span>
                    <button class="qty-btn" onclick="adjustQty('${p.id}', 1)">+</button>
                </div>
                
                <button class="add-to-cart-btn" onclick="cartAction('${p.id}', '${safeName}', ${p.price}, '${img}', this)">
                    Add to Cart
                </button>
            </div>
        </div>`;
    }).join('');
}

// --- 5. Helper Functions ---
window.resetFilters = function() {
    document.getElementById('searchInput').value = '';
    document.getElementById('sortSelect').value = 'default';
    filterByCategory(null);
};

window.adjustQty = function(id, amt) {
    const el = document.getElementById(`q-${id}`);
    if (el) {
        let current = parseInt(el.textContent) || 1;
        el.textContent = Math.max(1, current + amt);
    }
};

// --- Cart Logic ---
const Cart = {
    getCart() {
        try {
            const cart = localStorage.getItem('wahid-cart');
            return cart ? JSON.parse(cart) : [];
        } catch (e) { return []; }
    },
    saveCart(items) {
        localStorage.setItem('wahid-cart', JSON.stringify(items));
        this.updateHeaderCount();
    },
    updateHeaderCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + (parseInt(item.quantity) || 0), 0);
        const countEl = document.getElementById('cartCount');
        if (countEl) countEl.textContent = count;
    }
};

window.cartAction = function(id, name, price, image, btnElement) {
    const qtySpan = document.getElementById(`q-${id}`);
    const qty = qtySpan ? parseInt(qtySpan.textContent) : 1;

    let cart = Cart.getCart();
    const existingItem = cart.find(item => String(item.id) === String(id));

    if (existingItem) {
        existingItem.quantity = parseInt(existingItem.quantity) + qty;
    } else {
        cart.push({ id, name, price, image, quantity: qty });
    }

    Cart.saveCart(cart);

    const originalText = btnElement.innerText;
    btnElement.innerText = "Added!";
    btnElement.style.backgroundColor = "#27ae60";

    if (qtySpan) qtySpan.textContent = '1';

    setTimeout(() => {
        btnElement.innerText = originalText;
        btnElement.style.backgroundColor = "";
    }, 800);
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initProductsPage();
    Cart.updateHeaderCount();
});