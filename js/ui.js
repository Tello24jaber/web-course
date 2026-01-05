// Toast notification system
export function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 10);
  
  // Remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Loading spinner
export function showLoading(element) {
  const spinner = document.createElement('div');
  spinner.className = 'spinner';
  spinner.innerHTML = '<div class="spinner-ring"></div>';
  element.appendChild(spinner);
  return spinner;
}

export function hideLoading(spinner) {
  if (spinner && spinner.parentNode) {
    spinner.remove();
  }
}

// Set loading state on button
export function setButtonLoading(button, loading) {
  if (loading) {
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.innerHTML = '<span class="spinner-small"></span> Loading...';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

// Format currency
export function formatCurrency(amount) {
  return `$${parseFloat(amount).toFixed(2)}`;
}

// Format date
export function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Update cart count in navbar
export async function updateCartCount() {
  const cartCountEl = document.querySelector('.cart-count');
  if (!cartCountEl) return;

  try {
    const { getCurrentUser } = await import('./supabaseClient.js');
    const { getCartItems } = await import('./api.js');
    
    const user = await getCurrentUser();
    if (!user) {
      cartCountEl.textContent = '0';
      cartCountEl.style.display = 'none';
      return;
    }

    const result = await getCartItems(user.id);
    if (result.success) {
      const totalItems = result.data.reduce((sum, item) => sum + item.quantity, 0);
      cartCountEl.textContent = totalItems;
      cartCountEl.style.display = totalItems > 0 ? 'flex' : 'none';
    }
  } catch (error) {
    console.error('Error updating cart count:', error);
  }
}

// Update navbar based on auth state
export async function updateNavbar() {
  try {
    const { getCurrentUser, isAdmin } = await import('./supabaseClient.js');
    
    const user = await getCurrentUser();
    const authLinks = document.querySelector('.auth-links');
    const userLinks = document.querySelector('.user-links');
    const adminLink = document.querySelector('.admin-link');

    if (!authLinks || !userLinks) return;

    if (user) {
      authLinks.style.display = 'none';
      userLinks.style.display = 'flex';
      
      // Check if user is admin
      const adminStatus = await isAdmin();
      if (adminLink) {
        adminLink.style.display = adminStatus ? 'block' : 'none';
      }
    } else {
      authLinks.style.display = 'flex';
      userLinks.style.display = 'none';
      if (adminLink) {
        adminLink.style.display = 'none';
      }
    }

    // Update cart count
    await updateCartCount();
  } catch (error) {
    console.error('Error updating navbar:', error);
  }
}

// Create product card HTML
export function createProductCard(product) {
  const imageUrl = product.image_urls && product.image_urls.length > 0 
    ? product.image_urls[0] 
    : 'https://via.placeholder.com/300x400?text=No+Image';

  return `
    <div class="product-card" data-id="${product.id}">
      <div class="product-image">
        <img src="${imageUrl}" alt="${product.name}" loading="lazy">
        <div class="product-overlay">
          <a href="product.html?id=${product.id}" class="btn btn-primary">View Details</a>
        </div>
      </div>
      <div class="product-info">
        <h3 class="product-name">${product.name}</h3>
        <p class="product-price">${formatCurrency(product.price)}</p>
        <p class="product-category">${product.category}</p>
      </div>
    </div>
  `;
}

// Show empty state
export function showEmptyState(container, message, icon = '📦') {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      <p class="empty-message">${message}</p>
    </div>
  `;
}

// Modal helpers
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

// Form validation
export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validateRequired(value) {
  return value && value.trim().length > 0;
}

export function showFieldError(field, message) {
  const error = document.createElement('span');
  error.className = 'field-error';
  error.textContent = message;
  
  // Remove existing error
  const existing = field.parentElement.querySelector('.field-error');
  if (existing) existing.remove();
  
  field.parentElement.appendChild(error);
  field.classList.add('error');
}

export function clearFieldError(field) {
  const error = field.parentElement.querySelector('.field-error');
  if (error) error.remove();
  field.classList.remove('error');
}

// Skeleton loader
export function createSkeletonCard() {
  return `
    <div class="product-card skeleton">
      <div class="skeleton-image"></div>
      <div class="skeleton-text"></div>
      <div class="skeleton-text short"></div>
    </div>
  `;
}

export function showSkeletonLoader(container, count = 8) {
  const skeletons = Array(count).fill(createSkeletonCard()).join('');
  container.innerHTML = skeletons;
}
