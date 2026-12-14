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
