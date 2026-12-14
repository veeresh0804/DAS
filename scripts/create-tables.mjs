// Tries to create missing tables via various Supabase endpoints.

const supabaseUrl = 'https://vsizqqjgklkwpmlfmliu.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZzaXpxcWpna2xrd3BtbGZtbGl1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjgyNjAxMCwiZXhwIjoyMDk4NDAyMDEwfQ.fUUV46Jp5U0mMyISO7o5HWqux9p7rxzehNbTKCFiPwo';

const sql = `
CREATE TABLE IF NOT EXISTS public.sheet_problems (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  topic_slug TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  problem_index INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sheet_problems_topic ON public.sheet_problems(topic_slug);
CREATE INDEX IF NOT EXISTS idx_sheet_problems_index ON public.sheet_problems(problem_index);

CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, problem_id)
);
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can CRUD own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can CRUD own bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;
`;

async function tryEndpoint(url, body) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text.slice(0, 500) };
  } catch (e) {
    return { status: 0, body: e.message };
  }
}

async function main() {
  // Try /sql endpoint
  console.log('Trying /sql...');
  console.log(await tryEndpoint(`${supabaseUrl}/sql`, { query: sql }));

  // Try /rest/v1/rpc/ with raw query
  console.log('Trying /rest/v1/rpc/...');
  console.log(await tryEndpoint(`${supabaseUrl}/rest/v1/rpc/`, { query: sql }));

  // Try pg_settings endpoint
  console.log('Trying /pg/...');
  console.log(await tryEndpoint(`${supabaseUrl}/pg/`, { query: sql }));

  console.log('\nIf all above failed, paste scripts/setup.sql into Supabase Dashboard SQL Editor.');
}

main();
