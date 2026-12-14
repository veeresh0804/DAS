-- ============================================================
-- DAS Tracker — PostgreSQL Schema (Supabase)
-- Run this in the Supabase SQL editor to set up all tables.
-- ============================================================

-- 0. Helper: check if user is admin (avoids RLS recursion)
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql stable security definer;

-- 1. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  leetcode_username text,
  role          text not null default 'student' check (role in ('student', 'admin')),
  start_date    date default null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.is_admin());

-- 2. TOPICS
create table if not exists public.topics (
  id            text primary key,
  name          text not null,
  slug          text not null unique
);

-- 3. CURRICULUM DAYS
create table if not exists public.curriculum_days (
  id            serial primary key,
  day_number    integer not null unique,
  topics        jsonb not null default '[]',
  description   text,
  youtube_links jsonb not null default '[]'
);

-- 4. PROBLEMS (old LeetCode bank)
create table if not exists public.problems (
  id              text primary key,
  leetcode_number integer not null,
  title           text not null,
  difficulty      text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  link            text not null,
  topic_id        text references public.topics(id)
);

-- 5. SHEET PROBLEMS (447 DSA problems)
create table if not exists public.sheet_problems (
  id            text primary key,
  title         text not null,
  topic         text not null,
  topic_slug    text not null,
  url           text not null default '',
  problem_index integer not null
);

create index if not exists idx_sheet_problems_topic on public.sheet_problems(topic_slug);
create index if not exists idx_sheet_problems_index on public.sheet_problems(problem_index);

-- 6. DAY-PROBLEM MAPPING
create table if not exists public.day_problems (
  id            serial primary key,
  day_id        integer not null references public.curriculum_days(id) on delete cascade,
  problem_id    text not null references public.problems(id) on delete cascade,
  is_review     boolean not null default false,
  unique(day_id, problem_id)
);

-- 7. USER PROGRESS
create table if not exists public.user_progress (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  problem_id      text not null,
  day_id          integer references public.curriculum_days(id),
  status          text not null default 'pending' check (status in ('solved', 'skipped', 'pending')),
  verification    text not null default 'pending' check (verification in ('verified', 'manual', 'pending')),
  submission_url  text,
  solved_at       timestamptz,
  created_at      timestamptz not null default now(),
  unique(user_id, problem_id)
);

alter table public.user_progress enable row level security;

create index if not exists idx_user_progress_user_id on public.user_progress(user_id);

create policy "Users can CRUD own progress"
  on public.user_progress for all
  using (auth.uid() = user_id);

create policy "Admins can view all progress"
  on public.user_progress for select
  using (public.is_admin());

-- 8. STREAKS (materialized per user)
create table if not exists public.streaks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade unique,
  current_streak  integer not null default 0,
  longest_streak  integer not null default 0,
  last_activity   date,
  updated_at      timestamptz not null default now()
);

alter table public.streaks enable row level security;

create policy "Users can view own streak"
  on public.streaks for select
  using (auth.uid() = user_id);

create policy "Admins can view all streaks"
  on public.streaks for select
  using (public.is_admin());

-- 9. WEEKLY DIGESTS
create table if not exists public.weekly_digests (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles(id) on delete cascade,
  week_start          date not null,
  week_end            date not null,
  problems_solved     integer not null default 0,
  target_count        integer not null default 20,
  verified_solved     integer not null default 0,
  manual_solved       integer not null default 0,
  current_streak      integer not null default 0,
  weakest_topic       text,
  weakest_topic_pct   integer,
  days_active         integer not null default 0,
  created_at          timestamptz not null default now(),
  unique(user_id, week_start)
);

create index if not exists idx_weekly_digests_user_id on public.weekly_digests(user_id);

alter table public.weekly_digests enable row level security;

create policy "Users can view own digests"
  on public.weekly_digests for select
  using (auth.uid() = user_id);

create policy "Admins can view all digests"
  on public.weekly_digests for select
  using (public.is_admin());

-- 10. BOOKMARKS
create table if not exists public.bookmarks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  problem_id      text not null,
  created_at      timestamptz not null default now(),
  unique(user_id, problem_id)
);

alter table public.bookmarks enable row level security;

create index if not exists idx_bookmarks_user_id on public.bookmarks(user_id);

create policy "Users can CRUD own bookmarks"
  on public.bookmarks for all
  using (auth.uid() = user_id);

-- Helper: auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    'student'
  );
  insert into public.streaks (user_id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
