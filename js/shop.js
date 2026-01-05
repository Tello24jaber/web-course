import { getProducts } from './api.js';
import { createProductCard, showEmptyState, showSkeletonLoader, updateNavbar } from './ui.js';

const productsGrid = document.getElementById('productsGrid');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortFilter = document.getElementById('sortFilter');
const productCount = document.getElementById('productCount');

let allProducts = [];
let currentFilters = {
  search: '',
  category: 'all',
  sortBy: 'newest'
};

// Initialize
async function init() {
  await updateNavbar();
  await loadProducts();
  setupEventListeners();
}

// Load products
async function loadProducts() {
  showSkeletonLoader(productsGrid, 8);
  
  const result = await getProducts(currentFilters);
  
  if (result.success) {
    allProducts = result.data;
    displayProducts(allProducts);
  } else {
    showEmptyState(productsGrid, 'Failed to load products. Please try again.', '⚠️');
  }
}

// Display products
function displayProducts(products) {
  if (products.length === 0) {
    showEmptyState(productsGrid, 'No products found.', '🔍');
    productCount.textContent = '0 products';
    return;
  }

  productsGrid.innerHTML = products.map(product => createProductCard(product)).join('');
  productCount.textContent = `${products.length} product${products.length !== 1 ? 's' : ''}`;
}

// Setup event listeners
function setupEventListeners() {
  // Search
  searchInput.addEventListener('input', (e) => {
    currentFilters.search = e.target.value;
    applyFilters();
  });

  // Category filter
  categoryFilter.addEventListener('change', (e) => {
    currentFilters.category = e.target.value;
    applyFilters();
  });

  // Sort filter
  sortFilter.addEventListener('change', (e) => {
    currentFilters.sortBy = e.target.value;
    applyFilters();
  });
}

// Apply filters
async function applyFilters() {
  await loadProducts();
}

// Start
init();
