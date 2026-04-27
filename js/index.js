// --- Supabase Configuration ---
const SUPABASE_URL = 'https://hozgjykkzxrzwvgfqdtn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvemdqeWtrenhyend2Z2ZxZHRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxMTI3MzgsImV4cCI6MjA4MzY4ODczOH0.bv9rGyYvCR1WnbjpFN_CrgiuEaGIuVDOk0d8N7WizZ0';

// --- Supabase Fetch Utility ---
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

// --- Cart Management (Using your proven logic) ---
const Cart = {
    getCart() {
        try {
            const cart = localStorage.getItem('wahid-cart');
            return cart ? JSON.parse(cart) : [];
        } catch (e) { return []; }
    },

    saveCart(items) {
        localStorage.setItem('wahid-cart', JSON.stringify(items));
        this.updateCartCount();
    },

    updateCartCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + (item.quantity || 0), 0);
        const cartCountEl = document.getElementById('cartCount');
        if (cartCountEl) {
            cartCountEl.textContent = count;
        }
    }
};

// --- GLOBAL FUNCTIONS (Proven Category Page logic merged here) ---

window.adjustQty = function(id, amt) {
    const el = document.getElementById(`q-${id}`);
    if (el) {
        let current = parseInt(el.textContent) || 1;
        el.textContent = Math.max(1, current + amt);
    }
};

window.handleAddToCart = function(id, name, price, image, btnElement) {
    const qtySpan = document.getElementById(`q-${id}`);
    const qty = qtySpan ? parseInt(qtySpan.textContent) : 1;

    let cart = Cart.getCart();
    // Ensure ID comparison is consistent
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

    // Visual Feedback
    const originalText = btnElement.innerText;
    btnElement.innerText = "Added!";
    btnElement.style.backgroundColor = "#27ae60";

    // Reset UI
    if (qtySpan) qtySpan.textContent = '1';
    
    setTimeout(() => {
        btnElement.innerText = originalText;
        btnElement.style.backgroundColor = "";
    }, 800);
};

// --- Image Slider Logic ---
const ImageSlider = {
    currentIndex: 0,
    images: [],

    init() {
        this.images = document.querySelectorAll('.slider-image');
        if (this.images.length === 0) return;
        
        this.images[0].classList.add('active');
        this.setupDots();
        this.startAutoSlide();
    },

    setupDots() {
        const dotsContainer = document.getElementById('sliderDots');
        if (!dotsContainer) return;
        dotsContainer.innerHTML = '';
        this.images.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.className = `slider-dot ${index === 0 ? 'active' : ''}`;
            dot.onclick = () => this.goToSlide(index);
            dotsContainer.appendChild(dot);
        });
    },

    goToSlide(index) {
        this.images[this.currentIndex].classList.remove('active');
        const dots = document.querySelectorAll('.slider-dot');
        if (dots.length > 0) dots[this.currentIndex].classList.remove('active');
        
        this.currentIndex = index;
        
        this.images[this.currentIndex].classList.add('active');
        if (dots.length > 0) dots[this.currentIndex].classList.add('active');
    },

    nextSlide() {
        this.goToSlide((this.currentIndex + 1) % this.images.length);
    },

    startAutoSlide() {
        setInterval(() => this.nextSlide(), 5000);
    }
};

// --- Load Featured Products (main = true) ---
async function loadFeaturedProducts() {
    const featuredContainer = document.getElementById('featuredProducts');
    if (!featuredContainer) return;
    
    const products = await supabaseClient.fetchData('products', 'main=eq.true&select=*&order=id.asc');

    if (!products || products.length === 0) {
        featuredContainer.innerHTML = '<p class="no-data">No featured products available.</p>';
        return;
    }

    featuredContainer.innerHTML = products.map(product => {
        const productImg = product.image_url || 'https://via.placeholder.com/300x200';
        const safeName = product.name.replace(/'/g, "\\'");
        
        return `
        <div class="product-card">
            <div class="image-wrapper" onclick="window.location.href='product.html?id=${product.id}'">
                <img src="${productImg}" alt="${product.name}" class="product-image">
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-price">Rs. ${parseFloat(product.price).toFixed(2)}</p>
                
                <div class="quantity-selector">
                    <button class="qty-btn" onclick="adjustQty('${product.id}', -1)">−</button>
                    <span id="q-${product.id}" class="qty-value">1</span>
                    <button class="qty-btn" onclick="adjustQty('${product.id}', 1)">+</button>
                </div>
                
                <button class="add-to-cart-btn" 
                        onclick="handleAddToCart('${product.id}', '${safeName}', ${product.price}, '${productImg}', this)">
                    Add to Cart
                </button>
            </div>
        </div>
    `}).join('');
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    ImageSlider.init();
    Cart.updateCartCount();
    loadFeaturedProducts();
});