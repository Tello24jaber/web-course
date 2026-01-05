import { getOrders } from './api.js';
import { getCurrentUser } from './supabaseClient.js';
import { requireAuth } from './routerGuards.js';
import { formatCurrency, formatDate, showEmptyState, updateNavbar } from './ui.js';

const ordersContainer = document.getElementById('ordersContainer');

// Initialize
async function init() {
  const canProceed = await requireAuth();
  if (!canProceed) return;

  await updateNavbar();
  await loadOrders();
}

// Load orders
async function loadOrders() {
  const user = await getCurrentUser();
  if (!user) return;

  ordersContainer.innerHTML = '<div class="loading">Loading orders...</div>';

  const result = await getOrders(user.id);

  if (result.success) {
    if (result.data.length === 0) {
      showEmptyState(ordersContainer, 'No orders yet', '📦');
    } else {
      displayOrders(result.data);
    }
  } else {
    showEmptyState(ordersContainer, 'Failed to load orders', '⚠️');
  }
}

// Display orders
function displayOrders(orders) {
  ordersContainer.innerHTML = orders.map(order => {
    const statusClass = order.status === 'confirmed' ? 'confirmed' : 
                       order.status === 'cancelled' ? 'cancelled' : 'pending';

    return `
      <div class="order-card">
        <div class="order-header">
          <div class="order-info">
            <h3>Order #${order.id.slice(0, 8)}</h3>
            <p class="order-date">${formatDate(order.created_at)}</p>
          </div>
          <div class="order-status">
            <span class="status-badge ${statusClass}">${order.status}</span>
            <span class="order-total">${formatCurrency(order.total)}</span>
          </div>
        </div>
        
        <div class="order-details">
          <h4>Items:</h4>
          <div class="order-items">
            ${order.order_items.map(item => `
              <div class="order-item">
                <div class="order-item-info">
                  <span class="item-name">${item.name}</span>
                  <span class="item-details">Size: ${item.size} × ${item.quantity}</span>
                </div>
                <span class="item-price">${formatCurrency(item.price * item.quantity)}</span>
              </div>
            `).join('')}
          </div>
          
          <div class="shipping-address">
            <h4>Shipping Address:</h4>
            <p>
              ${order.shipping_address.fullName}<br>
              ${order.shipping_address.address}<br>
              ${order.shipping_address.city}, ${order.shipping_address.state} ${order.shipping_address.zipCode}<br>
              Phone: ${order.shipping_address.phone}
            </p>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Start
init();
