-- Admin Role System Migration
-- Run this in Supabase SQL Editor to add admin-only event creation

-- Step 1: Add role column to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user'
CHECK (role IN ('user', 'admin'));

-- Step 2: Create index for role lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Step 2.5: Update profiles and event_participants policies for public read
DROP POLICY IF EXISTS "profiles_read" ON profiles;
CREATE POLICY "profiles_read" ON profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "participants_read" ON event_participants;
CREATE POLICY "participants_read" ON event_participants
  FOR SELECT USING (true);

-- Step 3: Update RLS policies for events

-- Drop existing events policies
DROP POLICY IF EXISTS "events_read" ON events;
DROP POLICY IF EXISTS "events_insert" ON events;
DROP POLICY IF EXISTS "events_update" ON events;
DROP POLICY IF EXISTS "events_delete" ON events;

-- New events_read policy: Everyone can read events (including anonymous users)
CREATE POLICY "events_read" ON events
  FOR SELECT USING (true);

-- New events_insert policy: Only admins can create events
CREATE POLICY "events_insert" ON events
  FOR INSERT WITH CHECK (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );

-- New events_update policy: Only creator (who must be admin) can update
CREATE POLICY "events_update" ON events
  FOR UPDATE USING (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );

-- New events_delete policy: Only creator (who must be admin) can delete
CREATE POLICY "events_delete" ON events
  FOR DELETE USING (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );

-- Step 4: Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = user_id
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Grant admin role to specific user (replace with actual user ID)
-- UPDATE profiles SET role = 'admin' WHERE id = 'your-user-uuid-here';

-- Step 6: View to list all admins (useful for debugging)
CREATE OR REPLACE VIEW admin_users AS
SELECT id, username, role, created_at
FROM profiles
WHERE role = 'admin';

-- Grant access to the view
GRANT SELECT ON admin_users TO authenticated;
