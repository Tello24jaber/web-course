# Quick Setup Guide

## Step-by-Step Setup Instructions

### 1. Supabase Project Setup

1. **Create Account & Project**
   - Go to https://supabase.com
   - Sign up or log in
   - Click "New Project"
   - Choose organization and set project name
   - Set a strong database password
   - Select a region close to you
   - Wait for project to initialize (~2 minutes)

2. **Get Your Credentials**
   - Go to Project Settings > API
   - Copy your `Project URL` (looks like: `https://xxxxx.supabase.co`)
   - Copy your `anon/public` key (looks like: `eyJhbGc...`)

### 2. Database Setup

1. **Open SQL Editor**
   - In Supabase dashboard, click "SQL Editor" in the sidebar
   - Click "New query"

2. **Run Database Schema**
   - Copy the entire SQL schema from README.md (section "Database Setup")
   - Paste into SQL Editor
   - Click "Run" or press Ctrl+Enter
   - You should see "Success. No rows returned"

3. **Run RLS Policies**
   - Copy the entire RLS policies SQL from README.md
   - Create a new query
   - Paste and run
   - Verify success

3. **Create Auto-Profile Trigger (CRITICAL)**
   - Copy the trigger SQL from README.md (Section 3)
   - Create a new query
   - Paste and run
   - Verify with: `SELECT trigger_name FROM information_schema.triggers WHERE event_object_table = 'users';`
   - You should see `on_auth_user_created`

4. **Add Sample Products**
   - Copy the seed data SQL from README.md
   - Create a new query
   - Paste and run
   - You should see "Success. 12 rows returned" or similar

### 3. Storage Setup

1. **Create Storage Bucket**
   - Go to Storage in Supabase dashboard
   - Click "New bucket"
   - Name: `product-images`
   - Make it **Public**
   - Click "Create bucket"

2. **Set Storage Policies**
   - Click on the `product-images` bucket
   - Go to "Policies" tab
   - Click "New Policy"
   - Add the storage policies from README.md

### 4. Configure Application

1. **Update Config File**
   - Open `js/config.js` in your project
   - Replace `SUPABASE_URL` with your Project URL
   - Replace `SUPABASE_ANON_KEY` with your anon key

   ```javascript
   export const SUPABASE_URL = 'https://your-project-id.supabase.co';
   export const SUPABASE_ANON_KEY = 'your-anon-key-here';
   ```

2. **Save the file**

### 5. Run the Application

**Option A: VS Code Live Server (Recommended)**
1. Install "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"
4. Browser opens automatically at `http://localhost:5500`

**Option B: Python**
```bash
# Navigate to project folder
cd path/to/web-course

# Python 3
python -m http.server 8000

# Open browser to http://localhost:8000
```

**Option C: Node.js**
```bash
npx http-server -p 8000
# Open browser to http://localhost:8000
```

**Option D: PHP**
```bash
php -S localhost:8000
# Open browser to http://localhost:8000
```

### 6. Disable Email Confirmation (Recommended for Development)

**Before creating your first user**, disable email confirmation for easier testing:

1. In Supabase dashboard, go to **Authentication**
2. Click **Providers** in the left sidebar
3. Click on **Email** provider
4. Scroll down to **Confirm email**
5. **Uncheck** "Enable email confirmations"
6. Click **Save**

This allows you to sign in immediately without confirming your email.

**Note:** Re-enable this in production for security.

### 7. Create Your First User

1. **Sign Up**
   - Go to `http://localhost:8000/auth.html`
   - Click "Sign Up" tab
   - Enter your name, email, and password
   - Click "Sign Up"
   - You should see a success message

2. **Sign In**
   - Click "Sign In" tab
   - Enter your email and password
   - Click "Sign In"
   - You should be redirected to the home page

### 8. Make Yourself an Admin

1. **Find Your User ID**
   - In Supabase dashboard, go to SQL Editor
   - Run this query:
   ```sql
   SELECT id, email FROM auth.users;
   ```
   - Copy your user ID

2. **Promote to Admin**
   - Run this query (replace with your ID):
   ```sql
   UPDATE profiles SET role = 'admin' WHERE id = 'your-user-id-here';
   ```
   - You should see "Success. 1 rows updated"

3. **Verify**
   - Refresh your app
   - You should now see "Admin" link in navigation
   - Click it to access admin dashboard

### 8. Test the Application

**Customer Flow:**
1. ✅ Browse products on home page
2. ✅ Search/filter products in shop
3. ✅ View product details
4. ✅ Add items to cart (must be logged in)
5. ✅ View cart and update quantities
6. ✅ Checkout with shipping info
7. ✅ View order confirmation
8. ✅ Check order history

**Admin Flow:**
1. ✅ Access admin dashboard
2. ✅ Click "Add Product"
3. ✅ Fill in product details
4. ✅ Upload product images (select 1-3 images)
5. ✅ Save product
6. ✅ View product in shop
7. ✅ Edit product
8. ✅ Delete product

### Troubleshooting

**Problem: Can't access the site**
- ✅ Make sure you're using a local server (not opening file directly)
- ✅ Check console for errors (F12 > Console)

**Problem: "Network request failed" errors**
- ✅ Verify Supabase URL and key in `config.js`
- ✅ Check if Supabase project is active
- ✅ Check browser console for specific error

**Problem: "Row Level Security" errors**
- ✅ Make sure you ran all RLS policy SQL
- ✅ Verify policies in Supabase: Authentication > Policies
- ✅ Check that tables have RLS enabled

**Problem: "violates foreign key constraint cart_items_user_id_fkey"**
- ✅ The profile trigger wasn't created or didn't run
- ✅ Go to SQL Editor and run the trigger SQL from README.md Section 3
- ✅ For existing users without profiles, run this:
  ```sql
  INSERT INTO profiles (id, full_name, role)
  SELECT u.id, COALESCE(u.raw_user_meta_data->>'full_name', 'User'), 'user'
  FROM auth.users u
  WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id);
  ```
- ✅ Verify: `SELECT u.email, p.full_name FROM auth.users u LEFT JOIN profiles p ON u.id = p.id;`

**Problem: Can't upload images**
- ✅ Verify `product-images` bucket exists and is public
- ✅ Check storage policies are set correctly
- ✅ Make sure user has admin role
- ✅ Check file size (max 5MB) and type (jpg/png/webp)

**Problem: Can't sign in**
- ✅ Check if email confirmation is required
- ✅ Verify user exists in Authentication > Users
- ✅ Try resetting password

**Problem: Cart not working**
- ✅ Make sure you're logged in
- ✅ Check cart_items table policies
- ✅ Clear browser cache and cookies

**Problem: Admin panel not showing**
- ✅ Verify your profile role is 'admin' in database
- ✅ Log out and log back in
- ✅ Check browser console for errors

### Development Tips

**Viewing Database Data:**
- Go to Table Editor in Supabase
- Select table to view/edit data
- Use SQL Editor for complex queries

**Testing Emails:**
- Supabase provides test email inbox
- Go to Authentication > Users
- Check user's last sign-in

**Resetting Database:**
```sql
-- Clear all data (careful!)
DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM cart_items;
DELETE FROM products;
DELETE FROM profiles;

-- Re-run seed data
-- (paste seed SQL from README)
```

**Monitoring:**
- Use Supabase Logs to see API requests
- Check browser Network tab for failed requests
- Use browser Console for JavaScript errors

### Security Checklist

✅ Supabase URL and anon key are in `config.js`  
✅ Never commit real credentials to Git  
✅ RLS policies are enabled on all tables  
✅ Storage policies restrict uploads to admins  
✅ Product read access is public  
✅ Users can only access their own cart/orders  

### Next Steps

1. **Customize Design**
   - Edit `css/styles.css`
   - Change colors in CSS variables
   - Add your logo

2. **Add More Features**
   - Product reviews
   - Wishlist
   - Order tracking
   - Payment integration
   - Email notifications

3. **Deploy to Production**
   - Host on Netlify, Vercel, or GitHub Pages
   - Update Supabase URL in production config
   - Set up custom domain
   - Configure email templates in Supabase

### Support Resources

- **Supabase Docs:** https://supabase.com/docs
- **Supabase Discord:** https://discord.supabase.com
- **MDN Web Docs:** https://developer.mozilla.org

---

**Congratulations!** 🎉 You now have a fully functional e-commerce application!
