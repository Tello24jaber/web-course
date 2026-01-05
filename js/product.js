import { getProduct, addToCart } from './api.js';
import { getCurrentUser } from './supabaseClient.js';
import { formatCurrency, showToast, setButtonLoading, updateNavbar, updateCartCount } from './ui.js';

const productGallery = document.getElementById('productGallery');
const productName = document.getElementById('productName');
const productPrice = document.getElementById('productPrice');
const productDescription = document.getElementById('productDescription');
const productCategory = document.getElementById('productCategory');
const productStock = document.getElementById('productStock');
const sizeOptions = document.getElementById('sizeOptions');
const addToCartBtn = document.getElementById('addToCartBtn');

let currentProduct = null;
let selectedSize = null;

// Get product ID from URL
function getProductId() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

// Initialize
async function init() {
  await updateNavbar();
  
  const productId = getProductId();
  if (!productId) {
    window.location.href = '/shop.html';
    return;
  }

  await loadProduct(productId);
  setupEventListeners();
}

// Load product
async function loadProduct(id) {
  const result = await getProduct(id);
  
  if (result.success) {
    currentProduct = result.data;
    displayProduct(currentProduct);
  } else {
    showToast('Product not found', 'error');
    setTimeout(() => {
      window.location.href = '/shop.html';
    }, 2000);
  }
}

// Display product
function displayProduct(product) {
  // Gallery
  if (product.image_urls && product.image_urls.length > 0) {
    const mainImage = product.image_urls[0];
    productGallery.innerHTML = `
      <div class="main-image">
        <img src="${mainImage}" alt="${product.name}" id="mainImage">
      </div>
      ${product.image_urls.length > 1 ? `
        <div class="thumbnail-images">
          ${product.image_urls.map((url, index) => `
            <img src="${url}" alt="${product.name}" class="${index === 0 ? 'active' : ''}" data-index="${index}">
          `).join('')}
        </div>
      ` : ''}
    `;

    // Thumbnail click handler
    if (product.image_urls.length > 1) {
      document.querySelectorAll('.thumbnail-images img').forEach(thumb => {
        thumb.addEventListener('click', (e) => {
          document.querySelectorAll('.thumbnail-images img').forEach(t => t.classList.remove('active'));
          e.target.classList.add('active');
          document.getElementById('mainImage').src = e.target.src;
        });
      });
    }
  } else {
    productGallery.innerHTML = `
      <div class="main-image">
        <img src="https://via.placeholder.com/600x800?text=No+Image" alt="${product.name}">
      </div>
    `;
  }

  // Details
  productName.textContent = product.name;
  productPrice.textContent = formatCurrency(product.price);
  productDescription.textContent = product.description || 'No description available.';
  productCategory.textContent = product.category;
  
  // Stock
  if (product.stock > 0) {
    productStock.textContent = `${product.stock} in stock`;
    productStock.className = 'stock in-stock';
  } else {
    productStock.textContent = 'Out of stock';
    productStock.className = 'stock out-of-stock';
    addToCartBtn.disabled = true;
  }

  // Sizes
  if (product.sizes && product.sizes.length > 0) {
    sizeOptions.innerHTML = product.sizes.map(size => `
      <button class="size-option" data-size="${size}">${size}</button>
    `).join('');

    // Size selection
    document.querySelectorAll('.size-option').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.size-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.dataset.size;
      });
    });
  }
}

// Setup event listeners
function setupEventListeners() {
  addToCartBtn.addEventListener('click', handleAddToCart);
}

// Handle add to cart
async function handleAddToCart() {
  // Check if user is logged in
  const user = await getCurrentUser();
  if (!user) {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/auth.html?return=${returnUrl}`;
    return;
  }

  // Check if size is selected
  if (!selectedSize) {
    showToast('Please select a size', 'error');
    return;
  }

  setButtonLoading(addToCartBtn, true);

  const result = await addToCart(user.id, currentProduct.id, selectedSize, 1);

  setButtonLoading(addToCartBtn, false);

  if (result.success) {
    await updateCartCount();
  }
}

// Start
init();
