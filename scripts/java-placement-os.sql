-- ============================================================
-- Java Placement OS — schema
-- Run this in the Supabase SQL editor (or psql).
-- Adds: java_topic_progress, revisions,
--       interview_question_progress, study_sessions
-- ============================================================

-- ---- Java topic progress (one row per user per roadmap topic) ----
create table if not exists public.java_topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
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
  user_id uuid not null references auth.users(id) on delete cascade,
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
  user_id uuid not null references auth.users(id) on delete cascade,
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
  user_id uuid not null references auth.users(id) on delete cascade,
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
  user_id uuid not null references auth.users(id) on delete cascade,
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
