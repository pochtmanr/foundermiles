-- DISABLE EMAIL CONFIRMATION
-- Run this in Supabase SQL Editor OR use the Dashboard UI method below

-- Method 1: Dashboard (Recommended)
-- 1. Go to: Authentication > Providers > Email
-- 2. Toggle OFF "Confirm email"
-- 3. Save

-- Method 2: SQL (if Method 1 doesn't work)
-- Note: This updates the auth.config table directly
UPDATE auth.config
SET confirm_email = false
WHERE id = 1;

-- If the above doesn't work, you may need to use the Dashboard method
-- as Supabase manages auth settings through their UI primarily.
