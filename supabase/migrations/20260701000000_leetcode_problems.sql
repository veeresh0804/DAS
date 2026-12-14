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
