-- ========================================
-- DATABASE UPDATE SCRIPT
-- Run this in Supabase SQL Editor
-- ========================================

-- 1. Update the orders table schema to use total_amount
ALTER TABLE orders 
RENAME COLUMN total TO total_amount;

-- 2. Update the status check constraint to include new statuses
ALTER TABLE orders 
DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders 
ADD CONSTRAINT orders_status_check 
CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled'));

-- 3. Add RLS policy for admins to update order status
CREATE POLICY "Admins can update orders" ON orders
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 4. Fix existing orders (if any have NULL total_amount after rename)
-- This updates any orders that might have issues
UPDATE orders 
SET total_amount = COALESCE(total_amount, 0.00) 
WHERE total_amount IS NULL;

-- ========================================
-- VERIFICATION QUERIES
-- ========================================

-- Check if the column was renamed successfully
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'orders' AND column_name = 'total_amount';

-- Check if the policy was created
SELECT policyname 
FROM pg_policies 
WHERE tablename = 'orders' AND policyname = 'Admins can update orders';

-- View all orders with their amounts
SELECT id, user_id, total_amount, status, created_at 
FROM orders 
ORDER BY created_at DESC;

-- ========================================
-- DEBUG: Check customer names issue
-- ========================================

-- Check if profiles exist for all users who have orders
SELECT 
  o.id as order_id,
  o.user_id,
  p.full_name,
  u.email,
  o.total_amount,
  o.status
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN auth.users u ON o.user_id = u.id
ORDER BY o.created_at DESC;

-- Check if any orders have users without profiles
SELECT 
  o.id as order_id,
  o.user_id,
  o.created_at,
  CASE 
    WHEN p.id IS NULL THEN 'NO PROFILE EXISTS'
    WHEN p.full_name IS NULL OR p.full_name = '' THEN 'PROFILE EXISTS BUT NAME IS EMPTY'
    ELSE 'OK'
  END as profile_status
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
WHERE p.id IS NULL OR p.full_name IS NULL OR p.full_name = '';

-- If profiles are missing, create them:
INSERT INTO profiles (id, full_name, role)
SELECT 
  o.user_id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.email, 'Customer'),
  'user'
FROM orders o
LEFT JOIN auth.users u ON o.user_id = u.id
WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = o.user_id)
ON CONFLICT (id) DO NOTHING;
