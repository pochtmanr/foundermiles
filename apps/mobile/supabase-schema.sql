-- Supabase Schema for Running App
-- Run this in your Supabase SQL Editor: https://yjnztmmphpdjisejyfgd.supabase.co

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  total_distance_km NUMERIC(10,2) DEFAULT 0,
  total_runs INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) <= 100),
  description TEXT CHECK (char_length(description) <= 500),
  start_time TIMESTAMPTZ NOT NULL,
  location_name TEXT NOT NULL,
  location_lat NUMERIC(9,6) NOT NULL CHECK (location_lat BETWEEN -90 AND 90),
  location_lng NUMERIC(9,6) NOT NULL CHECK (location_lng BETWEEN -180 AND 180),
  distance_km NUMERIC(10,2) DEFAULT 5.0,
  max_participants INTEGER,
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Event participants junction table
CREATE TABLE IF NOT EXISTS event_participants (
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'joined' CHECK (status IN ('joined', 'completed', 'no_show')),
  PRIMARY KEY (event_id, user_id)
);

-- Runs table
CREATE TABLE IF NOT EXISTS runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  distance_km NUMERIC(10,3) NOT NULL,
  duration_seconds INTEGER NOT NULL,
  route_geojson JSONB,
  avg_pace_per_km INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_start_time ON events(start_time);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_creator ON events(creator_id);
CREATE INDEX IF NOT EXISTS idx_runs_user ON runs(user_id);
CREATE INDEX IF NOT EXISTS idx_runs_event ON runs(event_id);

-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_read" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Events policies
CREATE POLICY "events_read" ON events
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "events_insert" ON events
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "events_update" ON events
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "events_delete" ON events
  FOR DELETE USING (auth.uid() = creator_id);

-- Event participants policies
CREATE POLICY "participants_read" ON event_participants
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "participants_join" ON event_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "participants_leave" ON event_participants
  FOR DELETE USING (auth.uid() = user_id);

-- Runs policies
CREATE POLICY "runs_read" ON runs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "runs_insert" ON runs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "runs_update" ON runs
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auto profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to update profile stats after run
CREATE OR REPLACE FUNCTION update_profile_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET
    total_distance_km = total_distance_km + NEW.distance_km,
    total_runs = total_runs + 1,
    updated_at = NOW()
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for updating profile stats
DROP TRIGGER IF EXISTS on_run_completed ON runs;
CREATE TRIGGER on_run_completed
  AFTER INSERT ON runs
  FOR EACH ROW EXECUTE FUNCTION update_profile_stats();
