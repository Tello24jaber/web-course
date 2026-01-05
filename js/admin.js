import { 
  getProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  uploadProductImage,
  getAllOrders,
  updateOrderStatus 
} from './api.js';
import { requireAdmin } from './routerGuards.js';
import { 
  formatCurrency, 
  showToast, 
  setButtonLoading, 
  updateNavbar,
  validateRequired,
  showFieldError,
  clearFieldError
} from './ui.js';
import { APP_CONFIG } from './config.js';

const productsTableBody = document.getElementById('productsTableBody');
const productModal = document.getElementById('productModal');
const productForm = document.getElementById('productForm');
const modalTitle = document.getElementById('modalTitle');
const addProductBtn = document.getElementById('addProductBtn');
const closeModalBtn = document.querySelector('.close-modal');
const cancelBtn = document.getElementById('cancelBtn');
const imagePreview = document.getElementById('imagePreview');
const productImages = document.getElementById('productImages');
const ordersTableBody = document.getElementById('ordersTableBody');
const productsTab = document.getElementById('productsTab');
const ordersTab = document.getElementById('ordersTab');
const productsSection = document.getElementById('productsSection');
const ordersSection = document.getElementById('ordersSection');

let editingProductId = null;
let uploadedImageUrls = [];

// Initialize
async function init() {
  const canProceed = await requireAdmin();
  if (!canProceed) return;

  await updateNavbar();
  await loadProducts();
  await loadOrders();
  setupEventListeners();
  setupTabSwitching();
}

// Load products
async function loadProducts() {
  productsTableBody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';

  const result = await getProducts();

  if (result.success) {
    displayProducts(result.data);
  } else {
    productsTableBody.innerHTML = '<tr><td colspan="7">Failed to load products</td></tr>';
  }
}

// Display products
function displayProducts(products) {
  if (products.length === 0) {
    productsTableBody.innerHTML = '<tr><td colspan="7">No products found</td></tr>';
    return;
  }

  productsTableBody.innerHTML = products.map(product => `
    <tr>
      <td>
        <img src="${product.image_urls?.[0] || 'https://via.placeholder.com/50'}" 
             alt="${product.name}" class="product-thumb">
      </td>
      <td>${product.name}</td>
      <td>${product.category}</td>
      <td>${formatCurrency(product.price)}</td>
      <td>${product.stock}</td>
      <td>${product.sizes?.join(', ') || 'N/A'}</td>
      <td class="actions">
        <button class="btn btn-small btn-secondary" onclick="window.adminPage.editProduct('${product.id}')">
          Edit
        </button>
        <button class="btn btn-small btn-danger" onclick="window.adminPage.deleteProduct('${product.id}')">
          Delete
        </button>
      </td>
    </tr>
  `).join('');
}

// Setup event listeners
function setupEventListeners() {
  addProductBtn.addEventListener('click', openAddModal);
  closeModalBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  productForm.addEventListener('submit', handleSubmit);
  productImages.addEventListener('change', handleImageSelect);

  // Close modal on outside click
  productModal.addEventListener('click', (e) => {
    if (e.target === productModal) {
      closeModal();
    }
  });

  // Clear errors on input
  productForm.querySelectorAll('input, textarea, select').forEach(input => {
    input.addEventListener('input', () => clearFieldError(input));
  });
}

// Open add modal
function openAddModal() {
  editingProductId = null;
  modalTitle.textContent = 'Add New Product';
  productForm.reset();
  imagePreview.innerHTML = '';
  uploadedImageUrls = [];
  productModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

// Open edit modal
async function openEditModal(productId) {
  editingProductId = productId;
  modalTitle.textContent = 'Edit Product';

  // Fetch product data
  const { getProduct } = await import('./api.js');
  const result = await getProduct(productId);

  if (result.success) {
    const product = result.data;
    
    // Fill form
    productForm.name.value = product.name;
    productForm.description.value = product.description || '';
    productForm.price.value = product.price;
    productForm.category.value = product.category;
    productForm.sizes.value = product.sizes?.join(',') || '';
    productForm.stock.value = product.stock;

    // Show existing images
    uploadedImageUrls = product.image_urls || [];
    displayImagePreviews();

    productModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

// Close modal
function closeModal() {
  productModal.classList.remove('active');
  document.body.style.overflow = '';
  productForm.reset();
  imagePreview.innerHTML = '';
  uploadedImageUrls = [];
  editingProductId = null;
}

// Handle image selection
async function handleImageSelect(e) {
  const files = Array.from(e.target.files);
  
  if (files.length === 0) return;

  // Validate files
  for (const file of files) {
    if (!APP_CONFIG.allowedImageTypes.includes(file.type)) {
      showToast(`${file.name} is not a valid image type`, 'error');
      return;
    }
    if (file.size > APP_CONFIG.maxFileSize) {
      showToast(`${file.name} exceeds maximum file size (5MB)`, 'error');
      return;
    }
  }

  // Upload files
  showToast('Uploading images...', 'info');

  for (const file of files) {
    const result = await uploadProductImage(file);
    if (result.success) {
      uploadedImageUrls.push(result.url);
    }
  }

  displayImagePreviews();
  productImages.value = ''; // Reset input
}

// Display image previews
function displayImagePreviews() {
  imagePreview.innerHTML = uploadedImageUrls.map((url, index) => `
    <div class="image-preview-item">
      <img src="${url}" alt="Product image">
      <button type="button" class="remove-image" data-index="${index}">×</button>
    </div>
  `).join('');

  // Remove image handlers
  imagePreview.querySelectorAll('.remove-image').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      uploadedImageUrls.splice(index, 1);
      displayImagePreviews();
    });
  });
}

// Validate form
function validateForm(formData) {
  let isValid = true;

  // Name
  if (!validateRequired(formData.get('name'))) {
    showFieldError(productForm.name, 'Product name is required');
    isValid = false;
  }

  // Price
  const price = parseFloat(formData.get('price'));
  if (!price || price <= 0) {
    showFieldError(productForm.price, 'Valid price is required');
    isValid = false;
  }

  // Category
  if (!validateRequired(formData.get('category'))) {
    showFieldError(productForm.category, 'Category is required');
    isValid = false;
  }

  // Stock
  const stock = parseInt(formData.get('stock'));
  if (stock === null || stock < 0) {
    showFieldError(productForm.stock, 'Valid stock quantity is required');
    isValid = false;
  }

  // Sizes
  if (!validateRequired(formData.get('sizes'))) {
    showFieldError(productForm.sizes, 'At least one size is required');
    isValid = false;
  }

  return isValid;
}

// Handle submit
async function handleSubmit(e) {
  e.preventDefault();

  const formData = new FormData(productForm);

  if (!validateForm(formData)) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  const productData = {
    name: formData.get('name'),
    description: formData.get('description'),
    price: parseFloat(formData.get('price')),
    category: formData.get('category'),
    sizes: formData.get('sizes').split(',').map(s => s.trim()),
    stock: parseInt(formData.get('stock')),
    image_urls: uploadedImageUrls
  };

  const submitBtn = productForm.querySelector('button[type="submit"]');
  setButtonLoading(submitBtn, true);

  let result;
  if (editingProductId) {
    result = await updateProduct(editingProductId, productData);
  } else {
    result = await createProduct(productData);
  }

  setButtonLoading(submitBtn, false);

  if (result.success) {
    closeModal();
    await loadProducts();
  }
}

// Delete product
async function handleDeleteProduct(productId) {
  if (!confirm('Are you sure you want to delete this product?')) {
    return;
  }

  const result = await deleteProduct(productId);

  if (result.success) {
    await loadProducts();
  }
}

// Load all customer orders
async function loadOrders() {
  if (!ordersTableBody) return;
  
  ordersTableBody.innerHTML = '<tr><td colspan="6">Loading...</td></tr>';

  const result = await getAllOrders();

  if (result.success) {
    displayOrders(result.data);
  } else {
    ordersTableBody.innerHTML = '<tr><td colspan="6">Failed to load orders</td></tr>';
  }
}

// Display orders
function displayOrders(orders) {
  if (!ordersTableBody) return;
  
  if (orders.length === 0) {
    ordersTableBody.innerHTML = '<tr><td colspan="7">No orders found</td></tr>';
    return;
  }

  ordersTableBody.innerHTML = orders.map(order => {
    const customerName = order.profiles?.full_name || 'Unknown Customer';
    const itemCount = order.order_items?.length || 0;
    const date = new Date(order.created_at).toLocaleDateString();
    const totalAmount = order.total_amount || order.total || 0;
    
    return `
      <tr>
        <td>#${order.id.slice(0, 8)}</td>
        <td>${customerName}</td>
        <td>${date}</td>
        <td>${itemCount} item${itemCount !== 1 ? 's' : ''}</td>
        <td>${formatCurrency(totalAmount)}</td>
        <td>
          <select class="status-select" onchange="adminPage.updateStatus('${order.id}', this.value)">
            <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
            <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
            <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
            <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td><span class="status-badge status-${order.status}">${order.status}</span></td>
      </tr>
    `;
  }).join('');
}

// Update order status
async function handleUpdateOrderStatus(orderId, status) {
  const result = await updateOrderStatus(orderId, status);
  if (result.success) {
    await loadOrders();
  }
}

// Setup tab switching
function setupTabSwitching() {
  if (!productsTab || !ordersTab) return;
  
  productsTab.addEventListener('click', () => {
    productsTab.classList.add('active');
    ordersTab.classList.remove('active');
    productsSection.classList.add('active');
    ordersSection.classList.remove('active');
  });

  ordersTab.addEventListener('click', () => {
    ordersTab.classList.add('active');
    productsTab.classList.remove('active');
    ordersSection.classList.add('active');
    productsSection.classList.remove('active');
  });
}

// Expose functions to window for onclick handlers
window.adminPage = {
  editProduct: openEditModal,
  deleteProduct: handleDeleteProduct,
  updateStatus: handleUpdateOrderStatus
};

// Start
init();
