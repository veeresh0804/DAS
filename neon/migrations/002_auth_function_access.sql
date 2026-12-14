-- RLS expressions resolve helpers when policies are created, but invoker RPCs
-- also need runtime access to the JWT helper schema.
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
grant execute on function auth.user_id() to authenticated;
