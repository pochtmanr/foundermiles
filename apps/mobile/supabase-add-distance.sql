-- ADD MISSING distance_km COLUMN TO EVENTS TABLE
-- Run this in Supabase SQL Editor

ALTER TABLE events
ADD COLUMN IF NOT EXISTS distance_km NUMERIC(10,2) DEFAULT 5.0;
