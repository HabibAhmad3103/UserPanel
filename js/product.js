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
            
            if (!response.ok) throw new Error(`Failed to fetch from ${table}`);
            return await response.json();
        } catch (error) {
            console.error(`Error fetching from ${table}:`, error);
            return [];
        }
    }
};

// --- Cart Management (Synced with categories.js) ---
const Cart = {
    getCart() {
        const cart = localStorage.getItem('wahid-cart');
        return cart ? JSON.parse(cart) : [];
    },

    saveCart(items) {
        localStorage.setItem('wahid-cart', JSON.stringify(items));
        this.updateCartCount();
    },

    addToCart(product, quantity = 1) {
        const cart = this.getCart();
        // Use String conversion to ensure ID matching works regardless of type
        const existingItem = cart.find(item => String(item.id) === String(product.id));

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image_url || product.image, 
                quantity: quantity
            });
        }

        this.saveCart(cart);
        // NOTIFICATION CALL REMOVED FROM HERE
    },

    updateCartCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + item.quantity, 0);
        const cartCountEl = document.getElementById('cartCount');
        if (cartCountEl) cartCountEl.textContent = count;
    }
};

// --- Product Manager ---
let currentProduct = null;
let productQuantity = 1;

function getProductIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

async function loadProductDetails() {
    const productId = getProductIdFromURL();
    if (!productId) {
        document.getElementById('productName').textContent = 'Product not found';
        return;
    }

    const products = await supabaseClient.fetchData('products', `select=*&id=eq.${productId}`);
    
    if (products.length > 0) {
        currentProduct = products[0];
        renderProductDetails();
        if (currentProduct.subcategory_id) {
            await loadRelatedProducts();
        }
    } else {
        document.getElementById('productName').textContent = 'Product not found';
    }
}

function renderProductDetails() {
    if (!currentProduct) return;

    const img = currentProduct.image_url || 'https://via.placeholder.com/500';
    
    document.getElementById('productImage').src = img;
    document.getElementById('productImage').alt = currentProduct.name;
    document.getElementById('productName').textContent = currentProduct.name;
    document.getElementById('productPrice').textContent = `Rs. ${parseFloat(currentProduct.price).toFixed(2)}`;
    document.getElementById('productDescription').textContent = currentProduct.description || 'No description available';
    
    const qValue = document.getElementById('productQuantity');
    if(qValue) qValue.textContent = productQuantity;

    const addBtn = document.getElementById('addToCartBtn');
    if(addBtn) {
        const newAddBtn = addBtn.cloneNode(true);
        addBtn.parentNode.replaceChild(newAddBtn, addBtn);
        newAddBtn.addEventListener('click', () => addProductToCart(currentProduct));
    }
}

async function loadRelatedProducts() {
    // Removed &limit=4 to fetch all products in this subcategory
    const relatedProducts = await supabaseClient.fetchData(
        'products',
        `select=*&subcategory_id=eq.${currentProduct.subcategory_id}&id=neq.${currentProduct.id}`
    );
    renderRelatedProducts(relatedProducts);
}

function renderRelatedProducts(products) {
    const grid = document.getElementById('relatedProductsGrid');
    if (!grid) return;
    
    if (products.length === 0) {
        grid.innerHTML = '<p>No similar products available</p>';
        return;
    }

    grid.innerHTML = products.map(product => {
        const img = product.image_url || 'https://via.placeholder.com/300x200';
        return `
        <div class="product-card" onclick="window.location.href = 'product.html?id=${product.id}'">
            <img src="${img}" alt="${product.name}" class="product-card-image">
            <div class="product-card-info">
                <h3 class="product-card-name">${product.name}</h3>
                <p class="product-card-price">Rs. ${parseFloat(product.price).toFixed(2)}</p>
            </div>
        </div>
    `}).join('');
}

window.updateProductQuantity = function(change) {
    productQuantity = Math.max(1, productQuantity + change);
    const qEl = document.getElementById('productQuantity');
    if (qEl) qEl.textContent = productQuantity;
};

function addProductToCart(product) {
    Cart.addToCart(product, productQuantity);
    productQuantity = 1;
    const qEl = document.getElementById('productQuantity');
    if (qEl) qEl.textContent = '1';
}

window.buyNow = function() {
    if (!currentProduct) return;
    Cart.addToCart(currentProduct, productQuantity);
    window.location.href = 'cart.html';
};

// --- Utilities ---
const ScrollToTop = {
    init() {
        const btn = document.getElementById('scrollToTopBtn');
        if (!btn) return;
        window.addEventListener('scroll', () => {
            btn.classList.toggle('show', window.scrollY > 300);
        });
        btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Cart.updateCartCount();
    loadProductDetails();
    ScrollToTop.init();
});