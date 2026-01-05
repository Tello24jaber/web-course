import { getCartItems, createOrder } from './api.js';
import { getCurrentUser } from './supabaseClient.js';
import { requireAuth } from './routerGuards.js';
import { formatCurrency, showToast, setButtonLoading, updateNavbar, validateRequired, showFieldError, clearFieldError } from './ui.js';
import { APP_CONFIG } from './config.js';

const checkoutForm = document.getElementById('checkoutForm');
const orderSummary = document.getElementById('orderSummary');
const checkoutSubtotal = document.getElementById('checkoutSubtotal');
const checkoutShipping = document.getElementById('checkoutShipping');
const checkoutTotal = document.getElementById('checkoutTotal');
const placeOrderBtn = document.getElementById('placeOrderBtn');
const checkoutSection = document.getElementById('checkoutSection');
const successSection = document.getElementById('successSection');
const orderIdEl = document.getElementById('orderId');

let cartItems = [];
let orderTotal = 0;

// Initialize
async function init() {
  const canProceed = await requireAuth();
  if (!canProceed) return;

  await updateNavbar();
  await loadCheckoutData();
  setupEventListeners();
}

// Load checkout data
async function loadCheckoutData() {
  const user = await getCurrentUser();
  if (!user) return;

  const result = await getCartItems(user.id);

  if (result.success) {
    cartItems = result.data;
    
    if (cartItems.length === 0) {
      showToast('Your cart is empty', 'error');
      setTimeout(() => {
        window.location.href = '/shop.html';
      }, 2000);
      return;
    }

    displayOrderSummary();
  }
}

// Display order summary
function displayOrderSummary() {
  orderSummary.innerHTML = cartItems.map(item => {
    const product = item.products;
    return `
      <div class="summary-item">
        <span>${product.name} (${item.size}) x ${item.quantity}</span>
        <span>${formatCurrency(product.price * item.quantity)}</span>
      </div>
    `;
  }).join('');

  const subtotal = cartItems.reduce((sum, item) => {
    return sum + (item.products.price * item.quantity);
  }, 0);

  const shipping = APP_CONFIG.shippingCost;
  orderTotal = subtotal + shipping;

  checkoutSubtotal.textContent = formatCurrency(subtotal);
  checkoutShipping.textContent = formatCurrency(shipping);
  checkoutTotal.textContent = formatCurrency(orderTotal);
}

// Setup event listeners
function setupEventListeners() {
  checkoutForm.addEventListener('submit', handleSubmit);
  
  // Clear errors on input
  checkoutForm.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('input', () => clearFieldError(input));
  });
}

// Validate form
function validateForm(formData) {
  let isValid = true;

  // Full name
  const fullName = formData.get('fullName');
  if (!validateRequired(fullName)) {
    showFieldError(checkoutForm.fullName, 'Full name is required');
    isValid = false;
  }

  // Phone
  const phone = formData.get('phone');
  if (!validateRequired(phone)) {
    showFieldError(checkoutForm.phone, 'Phone number is required');
    isValid = false;
  }

  // City
  const city = formData.get('city');
  if (!validateRequired(city)) {
    showFieldError(checkoutForm.city, 'City is required');
    isValid = false;
  }

  // Address
  const address = formData.get('address');
  if (!validateRequired(address)) {
    showFieldError(checkoutForm.address, 'Address is required');
    isValid = false;
  }

  return isValid;
}

// Handle submit
async function handleSubmit(e) {
  e.preventDefault();

  const formData = new FormData(checkoutForm);

  if (!validateForm(formData)) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const shippingAddress = {
    fullName: formData.get('fullName'),
    phone: formData.get('phone'),
    city: formData.get('city'),
    state: formData.get('state'),
    zipCode: formData.get('zipCode'),
    address: formData.get('address')
  };

  setButtonLoading(placeOrderBtn, true);

  const user = await getCurrentUser();
  const result = await createOrder(user.id, orderTotal, shippingAddress, cartItems);

  setButtonLoading(placeOrderBtn, false);

  if (result.success) {
    // Show success section
    checkoutSection.style.display = 'none';
    successSection.style.display = 'block';
    orderIdEl.textContent = result.data.id;

    // Update cart count
    const { updateCartCount } = await import('./ui.js');
    await updateCartCount();
  }
}

// Start
init();
