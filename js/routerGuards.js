import { getCurrentUser } from './supabaseClient.js';

// Redirect to auth if not logged in
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/auth.html?return=${returnUrl}`;
    return false;
  }
  return true;
}

// Redirect to home if already logged in
export async function requireGuest() {
  const user = await getCurrentUser();
  if (user) {
    window.location.href = '/index.html';
    return false;
  }
  return true;
}

// Require admin role
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = '/auth.html';
    return false;
  }

  const { isAdmin } = await import('./supabaseClient.js');
  const adminStatus = await isAdmin();
  
  if (!adminStatus) {
    window.location.href = '/index.html';
    return false;
  }
  
  return true;
}
