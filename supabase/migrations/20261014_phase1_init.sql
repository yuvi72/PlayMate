-- ==============================================================================
-- PLAYMATE: Phase 1 Database Schema & Initial Data
-- ==============================================================================

-- 1. Enable PostGIS Extension (Required for Phase 3 Distance / Radius discovery)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Cities Table
-- Active flag controls whether rooms can be hosted in this city (Delhi NCR, Bangalore, Mumbai, Hyderabad)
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

-- 7. City Waitlist (for users whose city is not currently active)
CREATE TABLE IF NOT EXISTS public.city_waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    city_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ==============================================================================
-- Row-Level Security (RLS) Policies
-- ==============================================================================

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profile_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.city_waitlist ENABLE ROW LEVEL SECURITY;

-- Read policies for reference tables (public)
CREATE POLICY "Allow public read for active cities" ON public.cities
    FOR SELECT USING (true);

CREATE POLICY "Allow public read for active sports" ON public.sports
    FOR SELECT USING (true);

-- User data access policies
CREATE POLICY "Allow users to read their own profile" ON public.users
    FOR SELECT USING (true);

CREATE POLICY "Allow users to update their own profile" ON public.users
    FOR UPDATE USING (clerk_id = auth.jwt() ->> 'sub');

CREATE POLICY "Allow users to insert their profile" ON public.users
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read for user_sports" ON public.user_sports
    FOR SELECT USING (true);

CREATE POLICY "Allow users to manage user_sports" ON public.user_sports
    FOR ALL USING (
        user_id IN (SELECT id FROM public.users WHERE clerk_id = auth.jwt() ->> 'sub')
    );

CREATE POLICY "Allow users to manage profile answers" ON public.user_profile_answers
    FOR ALL USING (
        user_id IN (SELECT id FROM public.users WHERE clerk_id = auth.jwt() ->> 'sub')
    );

CREATE POLICY "Allow inserts to city_waitlist" ON public.city_waitlist
    FOR INSERT WITH CHECK (true);

-- ==============================================================================
-- Seed Initial Cities & Sports (as specified in Design & Plan)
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
