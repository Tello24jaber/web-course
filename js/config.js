// Supabase Configuration
// Replace these with your actual Supabase project credentials
export const SUPABASE_URL = 'https://omvrsqrretihbfyzskiz.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9tdnJzcXJyZXRpaGJmeXpza2l6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc2MDU0MjEsImV4cCI6MjA4MzE4MTQyMX0.QjlmYgjtajV0cbyTfN7hQ7Xb6nUDClwAi05bvYARU2s';

// App Configuration
export const APP_CONFIG = {
  shippingCost: 10.00,
  currency: '$',
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp'],
  storageBucket: 'product-images'
};
