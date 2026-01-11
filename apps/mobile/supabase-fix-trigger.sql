-- FIX: Update the handle_new_user function to handle username uniqueness
-- Run this in Supabase SQL Editor

-- First, make username nullable to avoid issues
ALTER TABLE profiles ALTER COLUMN username DROP NOT NULL;

-- Drop unique constraint on username (if it exists)
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_username_key;

-- Update the trigger function to handle conflicts better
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Also ensure profiles_read policy exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'profiles_read' AND tablename = 'profiles'
  ) THEN
    CREATE POLICY "profiles_read" ON profiles FOR SELECT USING (true);
  END IF;
END $$;
