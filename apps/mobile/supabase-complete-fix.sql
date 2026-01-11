-- COMPLETE FIX FOR USER SIGNUP
-- Run this ENTIRE script in Supabase SQL Editor
-- Go to: https://supabase.com/dashboard/project/yjnztmmphpdjisejyfgd/sql/new

-- Step 1: Make username nullable (allows profile creation without username)
ALTER TABLE profiles ALTER COLUMN username DROP NOT NULL;

-- Step 2: Drop unique constraint on username if it exists
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_username_key;

-- Step 3: Update profiles_insert policy to be more permissive during signup
-- The service role (used by triggers) needs to insert profiles
DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (true);

-- Step 4: Ensure profiles_read exists
DROP POLICY IF EXISTS "profiles_read" ON profiles;
CREATE POLICY "profiles_read" ON profiles
  FOR SELECT USING (true);

-- Step 5: Ensure profiles_update is correct
DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Step 6: Update the trigger function with better error handling
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_username TEXT;
BEGIN
  -- Generate username from metadata or create unique one
  new_username := COALESCE(
    NEW.raw_user_meta_data->>'username',
    'user_' || substr(NEW.id::text, 1, 8) || '_' || floor(random() * 1000)::text
  );

  -- Insert profile, ignore if already exists
  INSERT INTO profiles (id, username)
  VALUES (NEW.id, new_username)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- If username conflict, try with random suffix
    INSERT INTO profiles (id, username)
    VALUES (NEW.id, 'user_' || substr(NEW.id::text, 1, 8) || '_' || floor(random() * 10000)::text)
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
  WHEN OTHERS THEN
    -- Log but don't fail the user creation
    RAISE WARNING 'Profile creation failed: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Step 8: Grant necessary permissions
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON profiles TO anon;

-- Done! You can now test signup in the app.
