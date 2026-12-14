-- New practice records are accessible only through authenticated app handlers.
create table public.problem_notes (
  user_id uuid references neon_auth."user"(id) on delete cascade,
  problem_slug text not null,
  approach text not null default '',
  mistake text not null default '',
  edge_case text not null default '',
  takeaway text not null default '',
  confidence integer not null default 3 check(confidence between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key(user_id,problem_slug),
  check(length(approach)<=4000 and length(mistake)<=4000 and length(edge_case)<=4000 and length(takeaway)<=4000)
);
create table public.problem_reviews (
  user_id uuid references neon_auth."user"(id) on delete cascade,
  problem_slug text not null,
  stage integer not null default 0 check(stage between 0 and 3),
  confidence integer not null default 3 check(confidence between 1 and 5),
  due_at timestamptz not null,
  reviewed_at timestamptz,
  primary key(user_id,problem_slug)
);
create index problem_reviews_due on public.problem_reviews(user_id,due_at);
create table public.weekly_learning_goals (
  user_id uuid references neon_auth."user"(id) on delete cascade,
  week_start date not null,
  solve_target integer not null check(solve_target between 1 and 100),
  topic_target integer not null check(topic_target between 1 and 36),
  primary key(user_id,week_start)
);
create table public.learned_topic_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  topic text not null,
  learned_at timestamptz not null default now()
);
create index learned_topic_events_user_date on public.learned_topic_events(user_id,learned_at);
create table public.coding_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  problem_slug text not null,
  started_at timestamptz not null default now(),
  duration_minutes integer not null check(duration_minutes between 5 and 120),
  finished_at timestamptz,
  hints_used integer check(hints_used between 0 and 20),
  confidence integer check(confidence between 1 and 5),
  outcome text check(outcome in ('solved','partial','stuck')),
  reflection text not null default '' check(length(reflection)<=4000)
);
create index coding_interviews_user_date on public.coding_interviews(user_id,started_at desc);
create unique index coding_interviews_one_active on public.coding_interviews(user_id) where finished_at is null;

alter table public.problem_notes enable row level security;
alter table public.problem_reviews enable row level security;
alter table public.weekly_learning_goals enable row level security;
alter table public.learned_topic_events enable row level security;
alter table public.coding_interviews enable row level security;
revoke all on public.problem_notes,public.problem_reviews,public.weekly_learning_goals,public.learned_topic_events,public.coding_interviews from public,anonymous,authenticated;

create function private.schedule_problem_review() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if TG_OP='DELETE' then
    delete from public.problem_reviews where user_id=old.user_id and problem_slug=substring(old.problem_id from 10);
    return old;
  end if;
  if new.problem_id like 'leetcode:%' then
    if new.status='solved' then
      insert into public.problem_reviews(user_id,problem_slug,due_at)
        values(new.user_id,substring(new.problem_id from 10),coalesce(new.solved_at,now())+interval '1 day')
        on conflict do nothing;
    else
      delete from public.problem_reviews where user_id=new.user_id and problem_slug=substring(new.problem_id from 10);
    end if;
  end if;
  return new;
end $$;
revoke all on function private.schedule_problem_review() from public;
create trigger schedule_problem_review after insert or update or delete on public.user_progress for each row execute function private.schedule_problem_review();
insert into public.problem_reviews(user_id,problem_slug,due_at)
 select user_id,substring(problem_id from 10),coalesce(solved_at,now())+interval '1 day'
 from public.user_progress where status='solved' and problem_id like 'leetcode:%' on conflict do nothing;

create function private.log_learned_topics() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.learned_topic_events(user_id,topic)
    select new.id,topic from unnest(new.learned_topics) topic
    where not(topic=any(coalesce(old.learned_topics,'{}')));
  return new;
end $$;
revoke all on function private.log_learned_topics() from public;
create trigger log_learned_topics after update of learned_topics on public.profiles for each row execute function private.log_learned_topics();
