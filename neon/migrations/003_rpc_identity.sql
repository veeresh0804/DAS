-- Neon owns the auth helper schema and does not delegate schema USAGE.
-- Resolve the helper at definition time while retaining invoker identity.
create function public.request_user_id() returns uuid language sql stable return auth.uid();
revoke all on function public.request_user_id() from public, anonymous;
grant execute on function public.request_user_id() to authenticated;

create or replace function public.set_learned_topic(topic text, learned boolean) returns text[]
language plpgsql security invoker set search_path = '' as $$
declare result text[];
begin
  if public.request_user_id() is null then raise exception 'Unauthorized'; end if;
  if topic is null or length(topic) > 100 then raise exception 'Invalid topic'; end if;
  update public.profiles set learned_topics = case when learned
    then array(select distinct unnest(coalesce(learned_topics, '{}') || array[topic]))
    else array_remove(coalesce(learned_topics, '{}'), topic) end,
    updated_at = now()
  where id = public.request_user_id() returning learned_topics into result;
  if not found then raise exception 'Profile not found'; end if;
  return result;
end;
$$;

create or replace function public.reset_learning_progress() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if public.request_user_id() is null then raise exception 'Unauthorized'; end if;
  delete from public.user_progress where user_id = public.request_user_id() and verification <> 'verified';
  delete from public.java_topic_progress where user_id = public.request_user_id();
  delete from public.revisions where user_id = public.request_user_id();
  delete from public.interview_question_progress where user_id = public.request_user_id();
  delete from public.study_sessions where user_id = public.request_user_id();
  delete from public.practice_attempts where user_id = public.request_user_id();
  update public.profiles set learned_topics = '{}' where id = public.request_user_id();
end;
$$;
