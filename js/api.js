import { supabaseClient } from './supabaseClient.js';
import { showToast } from './ui.js';

// ===== PRODUCTS =====

export async function getProducts(filters = {}) {
  try {
    let query = supabaseClient.from('products').select('*');

    // Apply filters
    if (filters.category && filters.category !== 'all') {
      query = query.eq('category', filters.category);
    }

    if (filters.search) {
      query = query.ilike('name', `%${filters.search}%`);
    }

    // Apply sorting
    if (filters.sortBy === 'price-low') {
      query = query.order('price', { ascending: true });
    } else if (filters.sortBy === 'price-high') {
      query = query.order('price', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching products:', error);
    return { success: false, error };
  }
}

export async function getProduct(id) {
  try {
    const { data, error } = await supabaseClient
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching product:', error);
    return { success: false, error };
  }
}

export async function createProduct(product) {
  try {
    const { data, error } = await supabaseClient
      .from('products')
      .insert([product])
      .select()
      .single();

    if (error) throw error;
    showToast('Product created successfully!', 'success');
    return { success: true, data };
  } catch (error) {
    console.error('Error creating product:', error);
    showToast(error.message || 'Failed to create product', 'error');
    return { success: false, error };
  }
}

export async function updateProduct(id, updates) {
  try {
    const { data, error } = await supabaseClient
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    showToast('Product updated successfully!', 'success');
    return { success: true, data };
  } catch (error) {
    console.error('Error updating product:', error);
    showToast(error.message || 'Failed to update product', 'error');
    return { success: false, error };
  }
}

export async function deleteProduct(id) {
  try {
    const { error } = await supabaseClient
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw error;
    showToast('Product deleted successfully!', 'success');
    return { success: true };
  } catch (error) {
    console.error('Error deleting product:', error);
    showToast(error.message || 'Failed to delete product', 'error');
    return { success: false, error };
  }
}

// ===== CART =====

export async function getCartItems(userId) {
  try {
    const { data, error } = await supabaseClient
      .from('cart_items')
      .select(`
        *,
        products (*)
      `)
      .eq('user_id', userId);

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching cart items:', error);
    return { success: false, error };
  }
}

export async function addToCart(userId, productId, size, quantity = 1) {
  try {
    // Check if item already exists in cart
    const { data: existing } = await supabaseClient
      .from('cart_items')
      .select('*')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .eq('size', size)
      .single();

    if (existing) {
      // Update quantity
      const { data, error } = await supabaseClient
        .from('cart_items')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      showToast('Cart updated!', 'success');
      return { success: true, data };
    } else {
      // Insert new item
      const { data, error } = await supabaseClient
        .from('cart_items')
        .insert([
          {
            user_id: userId,
            product_id: productId,
            size,
            quantity
          }
        ])
        .select()
        .single();

      if (error) throw error;
      showToast('Added to cart!', 'success');
      return { success: true, data };
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast(error.message || 'Failed to add to cart', 'error');
    return { success: false, error };
  }
}

export async function updateCartItem(id, quantity) {
  try {
    const { data, error } = await supabaseClient
      .from('cart_items')
      .update({ quantity })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error updating cart item:', error);
    showToast(error.message || 'Failed to update cart', 'error');
    return { success: false, error };
  }
}

export async function removeFromCart(id) {
  try {
    const { error } = await supabaseClient
      .from('cart_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    showToast('Item removed from cart', 'success');
    return { success: true };
  } catch (error) {
    console.error('Error removing from cart:', error);
    showToast(error.message || 'Failed to remove item', 'error');
    return { success: false, error };
  }
}

export async function clearCart(userId) {
  try {
    const { error } = await supabaseClient
      .from('cart_items')
      .delete()
      .eq('user_id', userId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error clearing cart:', error);
    return { success: false, error };
  }
}

// ===== ORDERS =====

export async function createOrder(userId, total, shippingAddress, cartItems) {
  try {
    // Create order
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .insert([
        {
          user_id: userId,
          total_amount: total,
          shipping_address: shippingAddress,
          status: 'pending'
        }
      ])
      .select()
      .single();

    if (orderError) throw orderError;

    // Create order items
    const orderItems = cartItems.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      name: item.products.name,
      price: item.products.price,
      size: item.size,
      quantity: item.quantity
    }));

    const { error: itemsError } = await supabaseClient
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    // Clear cart
    await clearCart(userId);

    showToast('Order placed successfully!', 'success');
    return { success: true, data: order };
  } catch (error) {
    console.error('Error creating order:', error);
    showToast(error.message || 'Failed to create order', 'error');
    return { success: false, error };
  }
}

export async function getOrders(userId) {
  try {
    const { data, error } = await supabaseClient
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (name, image_urls)
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching orders:', error);
    return { success: false, error };
  }
}

// Admin: Get all orders from all customers
export async function getAllOrders() {
  try {
    const { data, error } = await supabaseClient
      .from('orders')
      .select(`
        *,
        profiles!orders_user_id_fkey (full_name),
        order_items (
          *,
          products (name, image_urls)
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching all orders:', error);
    return { success: false, error };
  }
}

// Admin: Update order status
export async function updateOrderStatus(orderId, status) {
  try {
    const { data, error } = await supabaseClient
      .from('orders')
      .update({ status })
      .eq('id', orderId)
      .select()
      .single();

    if (error) throw error;
    showToast('Order status updated successfully', 'success');
    return { success: true, data };
  } catch (error) {
    console.error('Error updating order status:', error);
    showToast(error.message || 'Failed to update order status', 'error');
    return { success: false, error };
  }
}

// ===== STORAGE =====

export async function uploadProductImage(file) {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { data, error } = await supabaseClient.storage
      .from('product-images')
      .upload(filePath, file);

    if (error) throw error;

    // Get public URL
    const { data: { publicUrl } } = supabaseClient.storage
      .from('product-images')
      .getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error) {
    console.error('Error uploading image:', error);
    showToast(error.message || 'Failed to upload image', 'error');
    return { success: false, error };
  }
}

export async function deleteProductImage(url) {
  try {
    // Extract file path from URL
    const urlParts = url.split('/product-images/');
    if (urlParts.length < 2) return { success: false };

    const filePath = urlParts[1];

    const { error } = await supabaseClient.storage
      .from('product-images')
      .remove([filePath]);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting image:', error);
    return { success: false, error };
  }
}

// ===== PROFILE =====

export async function getProfile(userId) {
  try {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching profile:', error);
    return { success: false, error };
  }
}
