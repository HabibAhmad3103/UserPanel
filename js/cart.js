// --- 1. Supabase Configuration ---
const SUPABASE_URL = 'https://hozgjykkzxrzwvgfqdtn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvemdqeWtrenhyend2Z2ZxZHRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxMTI3MzgsImV4cCI6MjA4MzY4ODczOH0.bv9rGyYvCR1WnbjpFN_CrgiuEaGIuVDOk0d8N7WizZ0';

// --- 2. Supabase Fetch Utility ---
const supabaseClient = {
    async insertData(table, data) {
        try {
            const url = `${SUPABASE_URL}/rest/v1/${table}?apikey=${SUPABASE_ANON_KEY}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                    'Prefer': 'return=representation', 
                },
                body: JSON.stringify(data),
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                console.error(`🔴 Supabase Error in ${table}:`, result);
                alert(`Database Error: ${result.message}`);
                return null;
            }
            return result;
        } catch (error) {
            console.error(`Error inserting into ${table}:`, error);
            return null;
        }
    }
};

// --- 3. Cart Management (LocalStorage) ---
const CartManager = {
    getCart() {
        const cart = localStorage.getItem('wahid-cart');
        return cart ? JSON.parse(cart) : [];
    },

    saveCart(items) {
        localStorage.setItem('wahid-cart', JSON.stringify(items));
        this.updateCartCount();
    },

    updateCartCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + item.quantity, 0);
        const cartCountEl = document.getElementById('cartCount');
        if (cartCountEl) cartCountEl.textContent = count;
    },

    removeItem(productId) {
        let cart = this.getCart();
        cart = cart.filter(item => String(item.id) !== String(productId));
        this.saveCart(cart);
    },

    emptyCart() {
        localStorage.removeItem('wahid-cart');
        this.updateCartCount();
    }
};

// --- 4. Render Logic ---
function renderCart() {
    const cart = CartManager.getCart();
    const cartItemsContainer = document.getElementById('cartItems');
    if (!cartItemsContainer) return;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart" style="text-align:center; padding: 50px;">
                <p>Your cart is empty</p>
                <a href="index.html" class="continue-shopping-btn">Continue Shopping</a>
            </div>
        `;
        const placeOrderBtn = document.getElementById('placeOrderBtn');
        if (placeOrderBtn) placeOrderBtn.disabled = true;
        updateCartSummary();
        return;
    }

    const placeOrderBtn = document.getElementById('placeOrderBtn');
    if (placeOrderBtn) placeOrderBtn.disabled = false;

    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
                <h3 class="cart-item-name">${item.name}</h3>
                <p class="cart-item-price">Rs. ${parseFloat(item.price).toFixed(2)}</p>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateItemQuantity('${item.id}', -1)">−</button>
                    <span class="qty-value">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateItemQuantity('${item.id}', 1)">+</button>
                </div>
                <p class="item-total">Rs. ${(item.price * item.quantity).toFixed(2)}</p>
                <button class="remove-btn" onclick="removeItemFromUI('${item.id}')">Remove</button>
            </div>
        </div>
    `).join('');

    updateCartSummary();
}

// --- 5. Global UI Action Functions ---
window.updateItemQuantity = function(productId, change) {
    const cart = CartManager.getCart();
    const item = cart.find(item => String(item.id) === String(productId));
    if (item) {
        item.quantity = Math.max(1, item.quantity + change);
        CartManager.saveCart(cart);
        renderCart();
    }
};

window.removeItemFromUI = function(productId) {
    CartManager.removeItem(productId);
    renderCart();
};

function updateCartSummary() {
    const cart = CartManager.getCart();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const totalQuantity = cart.reduce((total, item) => total + item.quantity, 0);

    const subtotalEl = document.getElementById('subtotalAmount');
    const qtyEl = document.getElementById('totalQuantity');
    const totalEl = document.getElementById('totalAmount');
    const finalEl = document.getElementById('finalTotal');

    if(subtotalEl) subtotalEl.textContent = `Rs. ${subtotal.toFixed(2)}`;
    if(qtyEl) qtyEl.textContent = `${totalQuantity} items`;
    if(totalEl) totalEl.textContent = `Rs. ${subtotal.toFixed(2)}`;
    if(finalEl) finalEl.textContent = `Rs. ${subtotal.toFixed(2)}`;
}

// --- 6. Order Processing (Single Table Logic) ---
window.placeOrder = function() {
    document.getElementById('checkoutModal').classList.add('show');
};

window.closeCheckoutModal = function() {
    document.getElementById('checkoutModal').classList.remove('show');
};

let isSubmitting = false; 

async function submitOrder(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const cart = CartManager.getCart();
    if (cart.length === 0) return;

    const name = document.getElementById('customerName')?.value || 'Guest';
    const phone = document.getElementById('customerPhone').value;
    const address = document.getElementById('customerAddress').value;
    const total_amount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

    const submitBtn = e.target.querySelector('button[type="submit"]');
    
    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";

    // Map the cart items to include names AND quantities inside one array
    const detailedItems = cart.map(item => ({
        name: item.name,
        qty: parseInt(item.quantity),
        price: parseFloat(item.price)
    }));

    const orderData = {
        name: name,
        phone: phone,
        address: address,
        total_amount: parseFloat(total_amount),
        items: detailedItems // This stores everything in the JSONB column
    };

    // Single Insert Request
    const result = await supabaseClient.insertData('orders', orderData);

    if (result && result.length > 0) {
        CartManager.emptyCart();
        alert(`Order Placed Successfully!\nYour Order ID is: ${result[0].id}`);
        window.location.href = 'index.html';
    } else {
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = "Confirm Order";
    }
}

// --- 7. Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    CartManager.updateCartCount();
    renderCart();

    const orderBtn = document.getElementById('placeOrderBtn');
    if (orderBtn) orderBtn.onclick = window.placeOrder;

    const closeBtns = document.querySelectorAll('.cancel-btn, .close-checkout');
    closeBtns.forEach(btn => btn.onclick = window.closeCheckoutModal);

    const emptyBtn = document.getElementById('emptyCartBtn');
    if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
            if(confirm('Empty your cart?')) { 
                CartManager.emptyCart(); 
                renderCart(); 
            }
        });
    }

    const form = document.getElementById('checkoutForm');
    if (form) form.onsubmit = submitOrder;
});