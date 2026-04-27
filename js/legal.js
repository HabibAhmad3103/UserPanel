// Cart Management
const Cart = {
    getCart() {
        const cart = localStorage.getItem('wahid-cart');
        return cart ? JSON.parse(cart) : [];
    },

    updateCartCount() {
        const cart = this.getCart();
        const count = cart.reduce((total, item) => total + item.quantity, 0);
        const cartCountEl = document.getElementById('cartCount');
        if (cartCountEl) {
            cartCountEl.textContent = count;
        }
    }
};

// Scroll to Top Button
const ScrollToTop = {
    btn: null,

    init() {
        this.btn = document.getElementById('scrollToTopBtn');
        window.addEventListener('scroll', () => this.handleScroll());
        this.btn.addEventListener('click', () => this.scrollToTop());
    },

    handleScroll() {
        if (window.scrollY > 300) {
            this.btn.classList.add('show');
        } else {
            this.btn.classList.remove('show');
        }
    },

    scrollToTop() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    Cart.updateCartCount();
    ScrollToTop.init();
});
