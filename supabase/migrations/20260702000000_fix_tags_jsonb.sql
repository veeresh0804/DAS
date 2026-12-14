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
