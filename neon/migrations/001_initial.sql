-- DSA Tracker: Neon Auth + Data API schema. Applied transactionally by db:migrate.
-- Source migration: 20260630000100_setup.sql
-- ============================================================
-- DAS Tracker — Complete Database Setup
-- Paste this into Supabase Dashboard SQL Editor and run.
-- ============================================================

-- 0. Helper: check if user is admin (avoids RLS recursion)
-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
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


-- Source migration: 20260630000200_setup.sql
-- ============================================================
-- DAS Tracker — Complete Database Setup
-- Paste this into Supabase Dashboard SQL Editor and run.
-- ============================================================

-- 0. Helper: check if user is admin (avoids RLS recursion)
-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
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


-- Source migration: 20260701000000_leetcode_problems.sql
-- ============================================================
-- Migration: LeetCode Problems (3977 problems)
-- Creates the leetcode_problems table and cleans old tables
-- ============================================================

-- 1. Drop old curriculum-related tables (no longer needed)
DROP TABLE IF EXISTS public.day_problems CASCADE;
DROP TABLE IF EXISTS public.curriculum_days CASCADE;
DROP TABLE IF EXISTS public.sheet_problems CASCADE;
DROP TABLE IF EXISTS public.problems CASCADE;
DROP TABLE IF EXISTS public.topics CASCADE;

-- 2. Create leetcode_problems table
CREATE TABLE IF NOT EXISTS public.leetcode_problems (
  id              SERIAL PRIMARY KEY,
  leetcode_id     INTEGER NOT NULL UNIQUE,
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  topics          JSONB NOT NULL DEFAULT '[]',
  companies       JSONB NOT NULL DEFAULT '[]',
  acceptance_rate REAL,
  paid_only       BOOLEAN NOT NULL DEFAULT false,
  url             TEXT NOT NULL,
  tags            TEXT[] NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leetcode_problems_difficulty ON public.leetcode_problems(difficulty);
CREATE INDEX IF NOT EXISTS idx_leetcode_problems_tags ON public.leetcode_problems USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_leetcode_problems_topics ON public.leetcode_problems USING GIN(topics);
CREATE INDEX IF NOT EXISTS idx_leetcode_problems_search ON public.leetcode_problems USING GIN(to_tsvector('english', title));

ALTER TABLE public.leetcode_problems ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view leetcode problems"
  ON public.leetcode_problems FOR SELECT
  USING (true);

-- 3. Update user_progress to remove day_id FK constraint and add leetcode_problem_id reference
-- First drop the FK constraint on day_id
ALTER TABLE public.user_progress DROP CONSTRAINT IF EXISTS user_progress_day_id_fkey;
ALTER TABLE public.user_progress ALTER COLUMN day_id DROP NOT NULL;
ALTER TABLE public.user_progress ALTER COLUMN day_id SET DEFAULT NULL;

-- Source migration: 20260702000000_fix_tags_jsonb.sql
-- ============================================================
-- Migration: Fix tags column to JSONB for Supabase .contains() compatibility
-- Idempotent: safe to re-run.
-- ============================================================

-- Step 1: Drop old default if it exists (text[] can't auto-cast)
ALTER TABLE public.leetcode_problems
  ALTER COLUMN tags DROP DEFAULT;

-- Step 2: Convert text[] to jsonb using to_jsonb()
ALTER TABLE public.leetcode_problems
  ALTER COLUMN tags TYPE JSONB USING to_jsonb(tags);

-- Step 3: Set new jsonb default
ALTER TABLE public.leetcode_problems
  ALTER COLUMN tags SET DEFAULT '[]'::jsonb;

-- Indexes
DROP INDEX IF EXISTS idx_leetcode_problems_tags;
CREATE INDEX IF NOT EXISTS idx_leetcode_problems_tags
  ON public.leetcode_problems USING GIN(tags);

CREATE INDEX IF NOT EXISTS idx_leetcode_problems_difficulty
  ON public.leetcode_problems(difficulty);

CREATE INDEX IF NOT EXISTS idx_leetcode_problems_search
  ON public.leetcode_problems USING GIN(to_tsvector('english', title));

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_leetcode_problems_title_trgm
  ON public.leetcode_problems USING GIN(title gin_trgm_ops);

-- Source migration: 20260702000001_preparation_questions.sql
-- ============================================================
-- Migration: Preparation Questions
-- Stores SQL/Database, Shell, and other non-DSA problems
-- separated from the main LeetCode problem bank.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.preparation_questions (
  id              SERIAL PRIMARY KEY,
  source_id       INTEGER,
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL,
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  url             TEXT,
  acceptance_rate REAL,
  paid_only       BOOLEAN NOT NULL DEFAULT false,
  topics          JSONB NOT NULL DEFAULT '[]',
  companies       JSONB NOT NULL DEFAULT '[]',
  category        TEXT NOT NULL,
  importance      TEXT NOT NULL DEFAULT 'Practice' CHECK (importance IN ('Core', 'Practice', 'Optional')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prep_questions_category ON public.preparation_questions(category);
CREATE INDEX IF NOT EXISTS idx_prep_questions_difficulty ON public.preparation_questions(difficulty);
CREATE INDEX IF NOT EXISTS idx_prep_questions_search ON public.preparation_questions USING GIN(to_tsvector('english', title));

ALTER TABLE public.preparation_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view preparation questions"
  ON public.preparation_questions FOR SELECT
  USING (true);

-- Source migration: 20260702000002_add_topic_position.sql
ALTER TABLE preparation_questions
  ADD COLUMN IF NOT EXISTS topic_position integer DEFAULT 37,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 99999;

CREATE INDEX IF NOT EXISTS idx_preparation_sort ON preparation_questions(sort_order);

-- Populate for DSA 450 problems (topics stored as JSONB array like ["Array"])
UPDATE preparation_questions SET
  topic_position = CASE (topics->>0)
    WHEN 'Array' THEN 6
    WHEN 'Matrix' THEN 8
    WHEN 'String' THEN 7
    WHEN 'Searching & Sorting' THEN 13
    WHEN 'LinkedList' THEN 10
    WHEN 'Binary Trees' THEN 18
    WHEN 'Binary Search Trees' THEN 19
    WHEN 'Greedy' THEN 26
    WHEN 'Stacks & Queues' THEN 11
    WHEN 'Heap' THEN 20
    WHEN 'Graph' THEN 22
    WHEN 'Dynamic Programming' THEN 28
    WHEN 'BackTracking' THEN 25
    WHEN 'Trie' THEN 21
    WHEN 'Bit Manipulation' THEN 17
    ELSE 37
  END,
  sort_order = (CASE (topics->>0)
    WHEN 'Array' THEN 6
    WHEN 'Matrix' THEN 8
    WHEN 'String' THEN 7
    WHEN 'Searching & Sorting' THEN 13
    WHEN 'LinkedList' THEN 10
    WHEN 'Binary Trees' THEN 18
    WHEN 'Binary Search Trees' THEN 19
    WHEN 'Greedy' THEN 26
    WHEN 'Stacks & Queues' THEN 11
    WHEN 'Heap' THEN 20
    WHEN 'Graph' THEN 22
    WHEN 'Dynamic Programming' THEN 28
    WHEN 'BackTracking' THEN 25
    WHEN 'Trie' THEN 21
    WHEN 'Bit Manipulation' THEN 17
    ELSE 37
  END * 1000) + CASE difficulty
    WHEN 'Easy' THEN 0
    WHEN 'Medium' THEN 500
    WHEN 'Hard' THEN 800
    ELSE 500
  END
WHERE category = 'dsa450';
-- Source migration: 20260702000003_add_learned_topics.sql
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS learned_topics TEXT[] DEFAULT '{}';
-- Source migration: 20261115114656_secure_replacement_backend.sql
-- ============================================================
-- Java Placement OS — schema
-- Run this in the Supabase SQL editor (or psql).
-- Adds: java_topic_progress, revisions,
--       interview_question_progress, study_sessions
-- ============================================================

-- ---- Java topic progress (one row per user per roadmap topic) ----
create table if not exists public.java_topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  topic_id text not null,
  status text not null default 'planned'
    check (status in ('planned','learning','implementing','practicing','revising','interview_ready','mastered')),
  confidence int not null default 0 check (confidence between 0 and 5),
  actual_hours numeric(6,1) not null default 0,
  checklist text[] not null default '{}',
  started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

alter table public.java_topic_progress enable row level security;

drop policy if exists "java_topic_progress_select_own" on public.java_topic_progress;
create policy "java_topic_progress_select_own"
  on public.java_topic_progress for select
  using (auth.uid() = user_id);

drop policy if exists "java_topic_progress_insert_own" on public.java_topic_progress;
create policy "java_topic_progress_insert_own"
  on public.java_topic_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "java_topic_progress_update_own" on public.java_topic_progress;
create policy "java_topic_progress_update_own"
  on public.java_topic_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "java_topic_progress_delete_own" on public.java_topic_progress;
create policy "java_topic_progress_delete_own"
  on public.java_topic_progress for delete
  using (auth.uid() = user_id);

create index if not exists idx_java_topic_progress_user
  on public.java_topic_progress (user_id);

-- ---- Spaced revision schedule (day 1/3/7/14/30 after learning starts) ----
create table if not exists public.revisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  topic_id text not null,
  stage int not null check (stage between 1 and 5), -- 1:+1d 2:+3d 3:+7d 4:+14d 5:+30d
  scheduled_for date not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, topic_id, stage)
);

alter table public.revisions enable row level security;

drop policy if exists "revisions_select_own" on public.revisions;
create policy "revisions_select_own"
  on public.revisions for select
  using (auth.uid() = user_id);

drop policy if exists "revisions_insert_own" on public.revisions;
create policy "revisions_insert_own"
  on public.revisions for insert
  with check (auth.uid() = user_id);

drop policy if exists "revisions_update_own" on public.revisions;
create policy "revisions_update_own"
  on public.revisions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "revisions_delete_own" on public.revisions;
create policy "revisions_delete_own"
  on public.revisions for delete
  using (auth.uid() = user_id);

create index if not exists idx_revisions_user_due
  on public.revisions (user_id, scheduled_for);

-- ---- Interview question progress ----
create table if not exists public.interview_question_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  question_id text not null,
  answer_status text not null default 'not_started'
    check (answer_status in ('not_started','needs_revision','answered')),
  confidence int not null default 0 check (confidence between 0 and 5),
  last_reviewed timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);

alter table public.interview_question_progress enable row level security;

drop policy if exists "interview_q_progress_select_own" on public.interview_question_progress;
create policy "interview_q_progress_select_own"
  on public.interview_question_progress for select
  using (auth.uid() = user_id);

drop policy if exists "interview_q_progress_insert_own" on public.interview_question_progress;
create policy "interview_q_progress_insert_own"
  on public.interview_question_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "interview_q_progress_update_own" on public.interview_question_progress;
create policy "interview_q_progress_update_own"
  on public.interview_question_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "interview_q_progress_delete_own" on public.interview_question_progress;
create policy "interview_q_progress_delete_own"
  on public.interview_question_progress for delete
  using (auth.uid() = user_id);

create index if not exists idx_interview_q_progress_user
  on public.interview_question_progress (user_id);

-- ---- Daily study sessions ----
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  session_date date not null default current_date,
  topics text[] not null default '{}',
  target text,
  theory_done boolean not null default false,
  coding_done boolean not null default false,
  problems_solved int not null default 0,
  interview_questions int not null default 0,
  hours numeric(4,1) not null default 0,
  confidence int not null default 0 check (confidence between 0 and 5),
  notes text,
  main_mistake text,
  created_at timestamptz not null default now()
);

alter table public.study_sessions enable row level security;

drop policy if exists "study_sessions_select_own" on public.study_sessions;
create policy "study_sessions_select_own"
  on public.study_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "study_sessions_insert_own" on public.study_sessions;
create policy "study_sessions_insert_own"
  on public.study_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_update_own" on public.study_sessions;
create policy "study_sessions_update_own"
  on public.study_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_delete_own" on public.study_sessions;
create policy "study_sessions_delete_own"
  on public.study_sessions for delete
  using (auth.uid() = user_id);

create index if not exists idx_study_sessions_user_date
  on public.study_sessions (user_id, session_date desc);

-- ---- Practice attempts (powers weakness detection, growth velocity, learning DNA) ----
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  attempt_date date not null default current_date,
  topic_id text,
  dsa_pattern text,
  difficulty text check (difficulty in ('Easy','Medium','Hard')),
  problem_title text,
  first_attempt_min numeric(5,1),
  hints_used int not null default 0,
  solution_viewed boolean not null default false,
  solved boolean not null default false,
  retry_solved boolean,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.practice_attempts enable row level security;

drop policy if exists "practice_attempts_select_own" on public.practice_attempts;
create policy "practice_attempts_select_own"
  on public.practice_attempts for select
  using (auth.uid() = user_id);

drop policy if exists "practice_attempts_insert_own" on public.practice_attempts;
create policy "practice_attempts_insert_own"
  on public.practice_attempts for insert
  with check (auth.uid() = user_id);

drop policy if exists "practice_attempts_delete_own" on public.practice_attempts;
create policy "practice_attempts_delete_own"
  on public.practice_attempts for delete
  using (auth.uid() = user_id);

create index if not exists idx_practice_attempts_user_date
  on public.practice_attempts (user_id, attempt_date desc);


-- Explicit privileges: new Supabase projects do not automatically expose SQL-created tables.
create schema if not exists private;
revoke all on schema private from public, anonymous;
grant usage on schema private to authenticated;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function private.is_admin() from public, anonymous;
grant execute on function private.is_admin() to authenticated;
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles" on public.profiles for select to authenticated using ((select private.is_admin()));
drop policy if exists "Admins can view all progress" on public.user_progress;
create policy "Admins can view all progress" on public.user_progress for select to authenticated using ((select private.is_admin()));
drop function if exists public.is_admin();
revoke all on public.profiles from anonymous, authenticated;
grant select on public.profiles to authenticated;
grant update (name, leetcode_username, start_date, learned_topics, updated_at) on public.profiles to authenticated;
revoke all on public.user_progress from anonymous, authenticated;
grant select, insert, update, delete on public.user_progress to authenticated;
-- RLS isolates rows; this trigger separately protects trusted columns and immutable solve dates.
create or replace function private.guard_progress() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anonymous', 'authenticated') then
    if TG_OP = 'DELETE' then
      if old.verification = 'verified' then raise exception 'Verified progress cannot be removed'; end if;
      return old;
    end if;
    if new.verification = 'verified' then raise exception 'Verification is server managed'; end if;
    if TG_OP = 'UPDATE' and old.verification = 'verified' then
      raise exception 'Verified progress cannot be edited';
    end if;
  end if;
  if TG_OP <> 'DELETE' then
    if new.status = 'solved' then
      if TG_OP = 'UPDATE' and old.status = 'solved' and old.solved_at is not null then
        new.solved_at = old.solved_at;
      else new.solved_at = now(); end if;
    else new.solved_at = null; end if;
  end if;
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.guard_progress() from public, anonymous, authenticated;
create trigger protect_progress before insert or update or delete on public.user_progress for each row execute function private.guard_progress();

alter table public.streaks enable row level security;
create policy streaks_read_own on public.streaks for select to authenticated using ((select auth.uid()) = user_id);
alter table public.weekly_digests enable row level security;
create policy digests_read_own on public.weekly_digests for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.streaks, public.weekly_digests from anonymous, authenticated;
grant select on public.streaks, public.weekly_digests to authenticated;
revoke all on public.leetcode_problems, public.preparation_questions from anonymous, authenticated;
grant select on public.leetcode_problems, public.preparation_questions to anonymous, authenticated;
grant select, insert, update, delete on public.bookmarks, public.java_topic_progress, public.revisions,
  public.interview_question_progress, public.study_sessions, public.practice_attempts to authenticated;
revoke all on public.bookmarks, public.java_topic_progress, public.revisions,
  public.interview_question_progress, public.study_sessions, public.practice_attempts from anonymous;
grant usage on schema public to anonymous, authenticated;
-- Atomic topic mutation serializes concurrent updates to the same profile.
create or replace function public.set_learned_topic(topic text, learned boolean) returns text[]
language plpgsql security invoker set search_path = '' as $$
declare result text[];
begin
  if auth.uid() is null then raise exception 'Unauthorized'; end if;
  if topic is null or length(topic) > 100 then raise exception 'Invalid topic'; end if;
  update public.profiles set learned_topics = case when learned
    then array(select distinct unnest(coalesce(learned_topics, '{}') || array[topic]))
    else array_remove(coalesce(learned_topics, '{}'), topic) end,
    updated_at = now()
  where id = auth.uid() returning learned_topics into result;
  if not found then raise exception 'Profile not found'; end if;
  return result;
end;
$$;
revoke all on function public.set_learned_topic(text, boolean) from public, anonymous;
grant execute on function public.set_learned_topic(text, boolean) to authenticated;

-- Reset is a single transaction and operates only on the authenticated user's learning data.
-- Bookmarks, reports, account details and streak records are preserved.
create or replace function public.reset_learning_progress() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Unauthorized'; end if;
  delete from public.user_progress where user_id = auth.uid() and verification <> 'verified';
  delete from public.java_topic_progress where user_id = auth.uid();
  delete from public.revisions where user_id = auth.uid();
  delete from public.interview_question_progress where user_id = auth.uid();
  delete from public.study_sessions where user_id = auth.uid();
  delete from public.practice_attempts where user_id = auth.uid();
  update public.profiles set learned_topics = '{}' where id = auth.uid();
end;
$$;
revoke all on function public.reset_learning_progress() from public, anonymous;
grant execute on function public.reset_learning_progress() to authenticated;

create unique index if not exists preparation_slug_category on public.preparation_questions(slug, category);
-- A database-backed verification window works across serverless instances.
create table private.verification_windows (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 1
);
alter table private.verification_windows enable row level security;
create index verification_window_start on private.verification_windows(window_start);
revoke all on private.verification_windows from public, anonymous, authenticated;
create function private.claim_verification() returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n integer;
begin
  if uid is null then raise exception 'Unauthorized'; end if;
  delete from private.verification_windows where window_start < now() - interval '1 day';
  insert into private.verification_windows(user_id) values(uid)
  on conflict (user_id) do update set
    attempts = case when private.verification_windows.window_start < now() - interval '60 seconds' then 1 else least(private.verification_windows.attempts + 1, 6) end,
    window_start = case when private.verification_windows.window_start < now() - interval '60 seconds' then now() else private.verification_windows.window_start end
  returning attempts into n;
  return n <= 5;
end;
$$;
revoke all on function private.claim_verification() from public, anonymous;
grant execute on function private.claim_verification() to authenticated;
create function public.claim_verification() returns boolean language sql security invoker set search_path = '' as $$ select private.claim_verification(); $$;
revoke all on function public.claim_verification() from public, anonymous;
grant execute on function public.claim_verification() to authenticated;

ALTER TABLE public.profiles ADD COLUMN verified_leetcode_username text;
