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


-- Explicit privileges: new Supabase projects do not automatically expose SQL-created tables.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles" on public.profiles for select to authenticated using ((select private.is_admin()));
drop policy if exists "Admins can view all progress" on public.user_progress;
create policy "Admins can view all progress" on public.user_progress for select to authenticated using ((select private.is_admin()));
drop function if exists public.is_admin();
alter function public.handle_new_user() set search_path = '';
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, leetcode_username, start_date, learned_topics, updated_at) on public.profiles to authenticated;
revoke all on public.user_progress from anon, authenticated;
grant select, insert, update, delete on public.user_progress to authenticated;
-- RLS isolates rows; this trigger separately protects trusted columns and immutable solve dates.
create or replace function private.guard_progress() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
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
revoke all on function private.guard_progress() from public, anon, authenticated;
create trigger protect_progress before insert or update or delete on public.user_progress for each row execute function private.guard_progress();

alter table public.streaks enable row level security;
create policy streaks_read_own on public.streaks for select to authenticated using ((select auth.uid()) = user_id);
alter table public.weekly_digests enable row level security;
create policy digests_read_own on public.weekly_digests for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.streaks, public.weekly_digests from anon, authenticated;
grant select on public.streaks, public.weekly_digests to authenticated;
revoke all on public.leetcode_problems, public.preparation_questions from anon, authenticated;
grant select on public.leetcode_problems, public.preparation_questions to anon, authenticated;
grant select, insert, update, delete on public.bookmarks, public.java_topic_progress, public.revisions,
  public.interview_question_progress, public.study_sessions, public.practice_attempts to authenticated;
revoke all on public.bookmarks, public.java_topic_progress, public.revisions,
  public.interview_question_progress, public.study_sessions, public.practice_attempts from anon;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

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
revoke all on function public.set_learned_topic(text, boolean) from public, anon;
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
revoke all on function public.reset_learning_progress() from public, anon;
grant execute on function public.reset_learning_progress() to authenticated;

create unique index if not exists preparation_slug_category on public.preparation_questions(slug, category);
-- A database-backed verification window works across serverless instances.
create table private.verification_windows (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null default now(),
  attempts integer not null default 1
);
alter table private.verification_windows enable row level security;
create index verification_window_start on private.verification_windows(window_start);
revoke all on private.verification_windows from public, anon, authenticated;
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
revoke all on function private.claim_verification() from public, anon;
grant execute on function private.claim_verification() to authenticated;
create function public.claim_verification() returns boolean language sql security invoker set search_path = '' as $$ select private.claim_verification(); $$;
revoke all on function public.claim_verification() from public, anon;
grant execute on function public.claim_verification() to authenticated;
