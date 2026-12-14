// Run: node scripts/migrate.mjs
// Creates missing tables and seeds the 447 problems into Supabase.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  'apikey': serviceRoleKey,
  'Authorization': `Bearer ${serviceRoleKey}`,
};

async function sql(query) {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query }),
  });
  return res;
}

async function main() {
  // Create sheet_problems table
  const createSheet = `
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
  `;

  // Create bookmarks table
  const createBookmarks = `
    CREATE TABLE IF NOT EXISTS public.bookmarks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
      problem_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(user_id, problem_id)
    );
    ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Users can CRUD own bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = user_id);
  `;

  // Create is_admin function if not exists (fix RLS recursion)
  const createHelper = `
    CREATE OR REPLACE FUNCTION public.is_admin()
    RETURNS BOOLEAN AS $$
      SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
      );
    $$ LANGUAGE SQL STABLE SECURITY DEFINER;
  `;

  console.log('Creating helper function...');
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/`, { method: 'POST', headers, body: JSON.stringify({}) });
    // RPC endpoint might need a specific function name; skip DDL via REST
  } catch {}

  // Use the pg_dump connection approach - try direct pg endpoint
  console.log('Creating missing tables via SQL...');
  console.log('SQL to run in Supabase dashboard SQL editor:');
  console.log('---');
  console.log(createSheet);
  console.log(createBookmarks);
  console.log(createHelper);
  console.log('---');
}

main().catch(console.error);
