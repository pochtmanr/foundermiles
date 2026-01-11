-- Fix Missing Policies
-- Run this in Supabase SQL Editor to add missing policies

-- Add profiles_read policy (was missing)
CREATE POLICY "profiles_read" ON profiles
  FOR SELECT USING (true);

-- If you get "policy already exists" errors, run these DROP statements first:
-- DROP POLICY IF EXISTS "profiles_read" ON profiles;
-- DROP POLICY IF EXISTS "profiles_insert" ON profiles;
-- DROP POLICY IF EXISTS "profiles_update" ON profiles;
-- DROP POLICY IF EXISTS "events_read" ON events;
-- DROP POLICY IF EXISTS "events_insert" ON events;
-- DROP POLICY IF EXISTS "events_update" ON events;
-- DROP POLICY IF EXISTS "events_delete" ON events;
-- DROP POLICY IF EXISTS "participants_read" ON event_participants;
-- DROP POLICY IF EXISTS "participants_join" ON event_participants;
-- DROP POLICY IF EXISTS "participants_leave" ON event_participants;
-- DROP POLICY IF EXISTS "runs_read" ON runs;
-- DROP POLICY IF EXISTS "runs_insert" ON runs;
-- DROP POLICY IF EXISTS "runs_update" ON runs;
