# Clothing E-Commerce Web App

A fully functional clothing e-commerce application built with vanilla HTML, CSS, JavaScript, and Supabase.

## Features

- 🛍️ Product browsing with search, filter, and sort
- 🛒 Shopping cart with persistent storage
- 👤 User authentication (sign up/in/out)
- 📦 Order management
- 👔 Product categories (Hoodies, T-Shirts, Pants, Shoes)
- 🔐 Admin dashboard for product CRUD
- 📸 Image upload to Supabase Storage
- 📱 Responsive design

## Prerequisites

- A Supabase account (free tier works)
- A simple HTTP server (e.g., Live Server, Python, or Node.js)

## Supabase Setup

### 1. Create a New Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project
3. Note your project URL and anon key

### 2. Database Setup

Run the following SQL in your Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  category TEXT NOT NULL,
  sizes TEXT[] NOT NULL,
  stock INTEGER DEFAULT 0,
  image_urls TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cart items table
CREATE TABLE cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id, size)
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_amount NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  shipping_address JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_products_category ON products(category);
```

### 3. Create Auto-Profile Trigger (IMPORTANT - Run Before RLS)

**This trigger automatically creates a profile when a user signs up:**

```sql
-- Trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'), 'user');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Verify the trigger was created:**
```sql
SELECT trigger_name FROM information_schema.triggers 
WHERE event_object_table = 'users' AND trigger_schema = 'auth';
```

You should see `on_auth_user_created` in the results.

### 4. Row Level Security (RLS) Policies

Enable RLS and create policies:

```sql
-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Products policies (public read, admin write)
CREATE POLICY "Anyone can view products" ON products
  FOR SELECT USING (true);

CREATE POLICY "Admins can insert products" ON products
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update products" ON products
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can delete products" ON products
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Cart items policies
CREATE POLICY "Users can view own cart items" ON cart_items
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cart items" ON cart_items
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items" ON cart_items
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items" ON cart_items
  FOR DELETE USING (auth.uid() = user_id);

-- Orders policies
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Users can insert own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update orders" ON orders
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Order items policies
CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND (orders.user_id = auth.uid() OR 
           EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
    )
  );

CREATE POLICY "Users can insert order items" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND orders.user_id = auth.uid()
    )
  );
```

### 4. Storage Setup

1. Go to Storage in your Supabase dashboard
2. Create a new bucket called `product-images`
3. Make it **public**
4. Set up storage policies:

```sql
-- Allow public read access
CREATE POLICY "Public read access" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

-- Allow admins to upload
CREATE POLICY "Admins can upload images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images' AND
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Allow admins to delete
CREATE POLICY "Admins can delete images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images' AND
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

### 5. Seed Data

Insert sample products (run in SQL Editor):

```sql
-- Sample products
INSERT INTO products (name, description, price, category, sizes, stock, image_urls) VALUES
('Classic Black Hoodie', 'Comfortable cotton hoodie with modern fit', 59.99, 'Hoodies', ARRAY['S','M','L','XL','XXL'], 100, ARRAY['https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=500']),
('Gray Zip-Up Hoodie', 'Premium fleece hoodie with full zip', 69.99, 'Hoodies', ARRAY['S','M','L','XL'], 75, ARRAY['https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=500']),
('Navy Blue Hoodie', 'Classic pullover hoodie with kangaroo pocket', 54.99, 'Hoodies', ARRAY['M','L','XL'], 50, ARRAY['https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=500']),
('White Cotton T-Shirt', 'Essential crew neck t-shirt', 24.99, 'T-Shirts', ARRAY['S','M','L','XL'], 200, ARRAY['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500']),
('Black V-Neck T-Shirt', 'Slim fit v-neck tee', 29.99, 'T-Shirts', ARRAY['S','M','L','XL'], 150, ARRAY['https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=500']),
('Striped T-Shirt', 'Casual striped crew neck', 34.99, 'T-Shirts', ARRAY['M','L','XL'], 80, ARRAY['https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=500']),
('Blue Denim Jeans', 'Classic straight fit jeans', 79.99, 'Pants', ARRAY['28','30','32','34','36'], 120, ARRAY['https://images.unsplash.com/photo-1542272454315-7f6d6210df13?w=500']),
('Black Chinos', 'Slim fit chino pants', 64.99, 'Pants', ARRAY['28','30','32','34'], 90, ARRAY['https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=500']),
('Cargo Pants', 'Utility cargo pants with multiple pockets', 69.99, 'Pants', ARRAY['30','32','34','36'], 60, ARRAY['https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500']),
('White Sneakers', 'Classic white leather sneakers', 89.99, 'Shoes', ARRAY['7','8','9','10','11','12'], 100, ARRAY['https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500']),
('Black Running Shoes', 'Lightweight running shoes', 99.99, 'Shoes', ARRAY['7','8','9','10','11'], 85, ARRAY['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500']),
('Brown Boots', 'Leather ankle boots', 129.99, 'Shoes', ARRAY['8','9','10','11','12'], 45, ARRAY['https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=500']);
```

### 6. Disable Email Confirmation (For Development)

**Important:** For easier testing during development, disable email confirmation:

1. Go to **Authentication** > **Providers** > **Email**
2. Scroll to **Confirm email**
3. **Uncheck** "Enable email confirmations"
4. Click **Save**

This allows users to sign in immediately after signing up without confirming their email.

**Note:** For production, keep email confirmation enabled for security.

### 7. Fix Existing Users Without Profiles (If Needed)

If you created users **before** running the trigger, create their profiles manually:

```sql
-- Create profiles for existing users who don't have one
INSERT INTO profiles (id, full_name, role)
SELECT 
  u.id, 
  COALESCE(u.raw_user_meta_data->>'full_name', u.email, 'User'),
  'user'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM profiles p WHERE p.id = u.id
);
```

Verify all users have profiles:
```sql
SELECT u.email, p.full_name, p.role 
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id;
```

All users should have matching profile data (no NULL values).

### 8. Create Admin User

After signing up your first user, promote them to admin:

```sql
-- Find your user ID
SELECT id, email FROM auth.users;

-- Replace 'your-user-id' with your actual user ID from above
UPDATE profiles SET role = 'admin' WHERE id = 'your-user-id';
```

Example:
```sql
-- If your user ID is abc-123-def
UPDATE profiles SET role = 'admin' WHERE id = 'abc-123-def';
```

## Configuration

1. Open `js/config.js`
2. Replace the placeholder values with your Supabase credentials:

```javascript
export const SUPABASE_URL = 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = 'your-anon-key';
```

## Running Locally

Since this app uses ES Modules, you need to run it through a local server:

### Option 1: VS Code Live Server
1. Install the "Live Server" extension
2. Right-click `index.html`
3. Select "Open with Live Server"

### Option 2: Python
```bash
# Python 3
python -m http.server 8000
# Then open http://localhost:8000
```

### Option 3: Node.js
```bash
npx http-server -p 8000
# Then open http://localhost:8000
```

### Option 4: PHP
```bash
php -S localhost:8000
```

## Usage Guide

### For Customers

1. **Browse Products**: Visit the shop page to see all products
2. **Search & Filter**: Use the search bar and category filters
3. **View Details**: Click on any product for detailed view
4. **Add to Cart**: Select size and add items to cart
5. **Checkout**: Proceed to checkout and enter shipping details
6. **View Orders**: Check your order history in the Orders page

### For Admins

1. **Access Admin Panel**: Navigate to `/admin.html` (only visible to admin users)
2. **Add Products**: Use the form to create new products
3. **Upload Images**: Select and upload product images
4. **Edit Products**: Click edit to modify existing products
5. **Delete Products**: Remove products from the catalog

## Project Structure

```
/
├── assets/
│   └── images/          # Optional local images
├── css/
│   └── styles.css       # All styles
├── js/
│   ├── config.js        # Supabase configuration
│   ├── supabaseClient.js # Supabase client initialization
│   ├── auth.js          # Authentication functions
│   ├── api.js           # Database API calls
│   ├── ui.js            # UI helpers (toast, loading, etc.)
│   ├── routerGuards.js  # Route protection
│   ├── shop.js          # Shop page logic
│   ├── product.js       # Product detail page logic
│   ├── cart.js          # Cart page logic
│   ├── checkout.js      # Checkout page logic
│   ├── orders.js        # Orders page logic
│   └── admin.js         # Admin dashboard logic
├── index.html           # Home page
├── shop.html            # Product listing
├── product.html         # Product details
├── cart.html            # Shopping cart
├── checkout.html        # Checkout page
├── orders.html          # Order history
├── account.html         # User profile
├── auth.html            # Sign in/up
├── admin.html           # Admin dashboard
└── README.md            # This file
```

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Authentication**: Supabase Auth
- **Database**: PostgreSQL with Row Level Security
- **Storage**: Supabase Storage for images

## Features Implemented

✅ User authentication with session persistence  
✅ Product browsing with search, filter, sort  
✅ Shopping cart (database-persisted)  
✅ Checkout with order creation  
✅ Order history  
✅ User profile management  
✅ Admin product CRUD  
✅ Image upload to cloud storage  
✅ Row Level Security for data protection  
✅ Responsive design  
✅ Loading states and error handling  
✅ Toast notifications  
✅ Form validation  

## Security Notes

- All database tables use Row Level Security (RLS)
- Users can only access their own data
- Admin operations require admin role verification
- File uploads are restricted to admins
- All API calls use authenticated requests

## Troubleshooting

### CORS Errors
Make sure you're running the app through a local server, not opening the HTML file directly.

### Authentication Issues
- Verify your Supabase URL and anon key in `config.js`
- Check if your email confirmation is required in Supabase settings

### RLS Policy Errors
- Ensure all RLS policies are created correctly
- Check that the user has the correct role for admin operations

### Image Upload Issues
- Verify the `product-images` bucket exists and is public
- Check storage policies are set up correctly
- Ensure file size is under 5MB

## License

This is a demo project for educational purposes.
