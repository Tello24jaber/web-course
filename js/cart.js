import { getCartItems, updateCartItem, removeFromCart } from './api.js';
import { getCurrentUser } from './supabaseClient.js';
import { requireAuth } from './routerGuards.js';
import { formatCurrency, showEmptyState, updateNavbar, updateCartCount, showToast } from './ui.js';
import { APP_CONFIG } from './config.js';

const cartItemsContainer = document.getElementById('cartItems');
const subtotalEl = document.getElementById('subtotal');
const shippingEl = document.getElementById('shipping');
const totalEl = document.getElementById('total');
const checkoutBtn = document.getElementById('checkoutBtn');
const emptyCartEl = document.getElementById('emptyCart');
const cartSummaryEl = document.getElementById('cartSummary');

let cartItems = [];

// Initialize
async function init() {
  const canProceed = await requireAuth();
  if (!canProceed) return;

  await updateNavbar();
  await loadCart();
}

// Load cart
async function loadCart() {
  const user = await getCurrentUser();
  if (!user) return;

  const result = await getCartItems(user.id);

  if (result.success) {
    cartItems = result.data;
    displayCart();
  }
}

// Display cart
function displayCart() {
  if (cartItems.length === 0) {
    emptyCartEl.style.display = 'block';
    cartSummaryEl.style.display = 'none';
    cartItemsContainer.innerHTML = '';
    return;
  }

  emptyCartEl.style.display = 'none';
  cartSummaryEl.style.display = 'block';

  cartItemsContainer.innerHTML = cartItems.map(item => {
    const product = item.products;
    const imageUrl = product.image_urls && product.image_urls.length > 0 
      ? product.image_urls[0] 
      : 'https://via.placeholder.com/100';

    return `
      <div class="cart-item" data-id="${item.id}">
        <img src="${imageUrl}" alt="${product.name}" class="cart-item-image">
        <div class="cart-item-details">
          <h3 class="cart-item-name">${product.name}</h3>
          <p class="cart-item-size">Size: ${item.size}</p>
          <p class="cart-item-price">${formatCurrency(product.price)}</p>
        </div>
        <div class="cart-item-actions">
          <div class="quantity-controls">
            <button class="qty-btn" data-action="decrease" data-id="${item.id}">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="qty-btn" data-action="increase" data-id="${item.id}">+</button>
          </div>
          <button class="remove-btn" data-id="${item.id}">
            <span>🗑️</span> Remove
          </button>
        </div>
        <div class="cart-item-total">
          ${formatCurrency(product.price * item.quantity)}
        </div>
      </div>
    `;
  }).join('');

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    return sum + (item.products.price * item.quantity);
  }, 0);

  const shipping = APP_CONFIG.shippingCost;
  const total = subtotal + shipping;

  subtotalEl.textContent = formatCurrency(subtotal);
  shippingEl.textContent = formatCurrency(shipping);
  totalEl.textContent = formatCurrency(total);

  // Setup event listeners
  setupCartEventListeners();
}

// Setup event listeners
function setupCartEventListeners() {
  // Quantity controls
  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', handleQuantityChange);
  });

  // Remove buttons
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', handleRemove);
  });

  // Checkout button
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      window.location.href = '/checkout.html';
    });
  }
}

// Handle quantity change
async function handleQuantityChange(e) {
  const itemId = e.target.dataset.id;
  const action = e.target.dataset.action;
  
  const item = cartItems.find(i => i.id === itemId);
  if (!item) return;

  let newQuantity = item.quantity;
  if (action === 'increase') {
    newQuantity++;
  } else if (action === 'decrease' && newQuantity > 1) {
    newQuantity--;
  }

  if (newQuantity === item.quantity) return;

  const result = await updateCartItem(itemId, newQuantity);
  
  if (result.success) {
    item.quantity = newQuantity;
    displayCart();
    await updateCartCount();
  }
}

// Handle remove
async function handleRemove(e) {
  const itemId = e.target.closest('.remove-btn').dataset.id;
  
  if (!confirm('Remove this item from cart?')) return;

  const result = await removeFromCart(itemId);
  
  if (result.success) {
    cartItems = cartItems.filter(item => item.id !== itemId);
    displayCart();
    await updateCartCount();
  }
}

// Start
init();
