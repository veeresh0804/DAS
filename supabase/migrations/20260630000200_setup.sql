-- ============================================================
-- DAS Tracker — Complete Database Setup
-- Paste this into Supabase Dashboard SQL Editor and run.
-- ============================================================

-- 0. Helper: check if user is admin (avoids RLS recursion)
-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  leetcode_username TEXT,
  role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  start_date    DATE DEFAULT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin());

-- 2. TOPICS
CREATE TABLE IF NOT EXISTS public.topics (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE
);

-- 3. CURRICULUM DAYS
CREATE TABLE IF NOT EXISTS public.curriculum_days (
  id            SERIAL PRIMARY KEY,
  day_number    INTEGER NOT NULL UNIQUE,
  topics        JSONB NOT NULL DEFAULT '[]',
  description   TEXT,
  youtube_links JSONB NOT NULL DEFAULT '[]'
);

-- 4. PROBLEMS (old LeetCode bank)
CREATE TABLE IF NOT EXISTS public.problems (
  id              TEXT PRIMARY KEY,
  leetcode_number INTEGER NOT NULL,
  title           TEXT NOT NULL,
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  link            TEXT NOT NULL,
  topic_id        TEXT REFERENCES public.topics(id)
);

-- 5. SHEET PROBLEMS (447 DSA problems)
CREATE TABLE IF NOT EXISTS public.sheet_problems (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  topic         TEXT NOT NULL,
  topic_slug    TEXT NOT NULL,
  url           TEXT NOT NULL DEFAULT '',
  problem_index INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sheet_problems_topic ON public.sheet_problems(topic_slug);
CREATE INDEX IF NOT EXISTS idx_sheet_problems_index ON public.sheet_problems(problem_index);

-- 6. DAY-PROBLEM MAPPING
CREATE TABLE IF NOT EXISTS public.day_problems (
  id         SERIAL PRIMARY KEY,
  day_id     INTEGER NOT NULL REFERENCES public.curriculum_days(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  is_review  BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(day_id, problem_id)
);

-- 7. USER PROGRESS
CREATE TABLE IF NOT EXISTS public.user_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_id      TEXT NOT NULL,
  day_id          INTEGER REFERENCES public.curriculum_days(id),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('solved', 'skipped', 'pending')),
  verification    TEXT NOT NULL DEFAULT 'pending' CHECK (verification IN ('verified', 'manual', 'pending')),
  submission_url  TEXT,
  solved_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, problem_id)
);

ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can CRUD own progress" ON public.user_progress;
CREATE POLICY "Users can CRUD own progress" ON public.user_progress FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all progress" ON public.user_progress;
CREATE POLICY "Admins can view all progress" ON public.user_progress FOR SELECT USING (public.is_admin());

-- 8. STREAKS
CREATE TABLE IF NOT EXISTS public.streaks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  current_streak  INTEGER NOT NULL DEFAULT 0,
  longest_streak  INTEGER NOT NULL DEFAULT 0,
  last_activity   DATE,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. WEEKLY DIGESTS
CREATE TABLE IF NOT EXISTS public.weekly_digests (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_start        DATE NOT NULL,
  week_end          DATE NOT NULL,
  problems_solved   INTEGER NOT NULL DEFAULT 0,
  target_count      INTEGER NOT NULL DEFAULT 20,
  verified_solved   INTEGER NOT NULL DEFAULT 0,
  manual_solved     INTEGER NOT NULL DEFAULT 0,
  current_streak    INTEGER NOT NULL DEFAULT 0,
  weakest_topic     TEXT,
  weakest_topic_pct INTEGER,
  days_active       INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- 10. BOOKMARKS
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, problem_id)
);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can CRUD own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can CRUD own bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = user_id);

-- 11. AUTO-CREATE PROFILE ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, leetcode_username, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'user_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'user_name',
    'student'
  );
  INSERT INTO public.streaks (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
