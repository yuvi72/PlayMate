-- ==============================================================================
-- PLAYMATE: Full Database Schema & Initial Data
-- ==============================================================================

-- 1. Enable PostGIS Extension if available
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Cities Table
CREATE TABLE IF NOT EXISTS public.cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. Sports Table
CREATE TABLE IF NOT EXISTS public.sports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. Users Table (Keyed to Clerk user ID)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_id TEXT NOT NULL UNIQUE,
    email TEXT,
    phone_number TEXT,
    full_name TEXT,
    avatar_url TEXT,
    is_age_verified BOOLEAN NOT NULL DEFAULT false,
    selected_city_id UUID REFERENCES public.cities(id) ON DELETE SET NULL,
    onboarding_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. User Sports (Favorite sports with skill levels)
CREATE TABLE IF NOT EXISTS public.user_sports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    sport_id UUID NOT NULL REFERENCES public.sports(id) ON DELETE CASCADE,
    skill_level TEXT NOT NULL CHECK (skill_level IN ('Beginner', 'Intermediate', 'Advanced')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    UNIQUE(user_id, sport_id)
);

-- 6. User Onboarding Answers (Profile questionnaire)
CREATE TABLE IF NOT EXISTS public.user_profile_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    age_range TEXT CHECK (age_range IN ('18 to 24', '25 to 34', '35 to 44', '45+')),
    play_frequency TEXT CHECK (play_frequency IN ('Once a month', 'Weekly', 'Most days')),
    preferred_timing TEXT CHECK (preferred_timing IN ('Early morning', 'Evenings', 'Weekends')),
    bio TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. City Waitlist
CREATE TABLE IF NOT EXISTS public.city_waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    city_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 8. Rooms Table
CREATE TABLE IF NOT EXISTS public.rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    host_id TEXT NOT NULL,
    host_name TEXT NOT NULL,
    sport TEXT NOT NULL,
    sport_name TEXT NOT NULL,
    title TEXT NOT NULL,
    venue_name TEXT NOT NULL,
    date_text TEXT NOT NULL,
    time_text TEXT NOT NULL,
    players_needed INT NOT NULL,
    spots_filled INT NOT NULL DEFAULT 1,
    skill_level TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL DEFAULT 28.5700,
    longitude DOUBLE PRECISION NOT NULL DEFAULT 77.3200,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 9. Room Members (Join requests and participants)
CREATE TABLE IF NOT EXISTS public.room_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_avatar TEXT,
    skill_level TEXT DEFAULT 'Intermediate',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    UNIQUE(room_id, user_id)
);

-- 10. Room Messages (In-room chat)
CREATE TABLE IF NOT EXISTS public.room_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_avatar TEXT,
    is_host BOOLEAN NOT NULL DEFAULT false,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profile_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.city_waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_messages ENABLE ROW LEVEL SECURITY;

-- Drop any conflicting existing policies
DROP POLICY IF EXISTS "Public access for cities" ON public.cities;
DROP POLICY IF EXISTS "Public access for sports" ON public.sports;
DROP POLICY IF EXISTS "Public access for users" ON public.users;
DROP POLICY IF EXISTS "Public access for user_sports" ON public.user_sports;
DROP POLICY IF EXISTS "Public access for user_profile_answers" ON public.user_profile_answers;
DROP POLICY IF EXISTS "Public access for city_waitlist" ON public.city_waitlist;
DROP POLICY IF EXISTS "Public access for rooms" ON public.rooms;
DROP POLICY IF EXISTS "Public access for room_members" ON public.room_members;
DROP POLICY IF EXISTS "Public access for room_messages" ON public.room_messages;

-- Create open policies for client syncing
CREATE POLICY "Public access for cities" ON public.cities FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for sports" ON public.sports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for users" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for user_sports" ON public.user_sports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for user_profile_answers" ON public.user_profile_answers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for city_waitlist" ON public.city_waitlist FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for rooms" ON public.rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for room_members" ON public.room_members FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access for room_messages" ON public.room_messages FOR ALL USING (true) WITH CHECK (true);

-- ==============================================================================
-- Initial Seed Data
-- ==============================================================================

INSERT INTO public.cities (name, slug, is_active, latitude, longitude)
VALUES
    ('Delhi NCR', 'delhi-ncr', true, 28.6139, 77.2090),
    ('Bangalore', 'bangalore', true, 12.9716, 77.5946),
    ('Mumbai', 'mumbai', true, 19.0760, 72.8777),
    ('Hyderabad', 'hyderabad', true, 17.3850, 78.4867)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.sports (name, slug, icon, is_active)
VALUES
    ('Football', 'football', '⚽', true),
    ('Cricket', 'cricket', '🏏', true),
    ('Badminton', 'badminton', '🏸', true),
    ('Tennis', 'tennis', '🎾', true),
    ('Basketball', 'basketball', '🏀', true),
    ('Table tennis', 'table-tennis', '🏓', true)
ON CONFLICT (slug) DO NOTHING;
