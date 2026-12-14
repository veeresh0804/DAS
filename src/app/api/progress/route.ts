import { fetchAllRows } from '@/lib/db/paginate';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/neon/server';

export async function GET() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const progress = await fetchAllRows<any>((from,to) => client.from('user_progress').select('*').eq('user_id',user.id).order('id').range(from,to));
    return NextResponse.json({progress});
  } catch { return NextResponse.json({error:'Could not load progress'}, {status:500}); }

}

const VALID_STATUSES = ['solved', 'skipped', 'pending'];
const VALID_VERIFICATIONS = ['manual', 'pending'];

export async function POST(request: NextRequest) {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
    if (!body || Array.isArray(body) || typeof body !== "object") throw new Error("Invalid body");
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { problemId, status, verification, submissionUrl } = body as {
    problemId?: string;
    status?: string;
    verification?: string;
    submissionUrl?: string;
  };

  if (!problemId || typeof problemId !== 'string') {
    return NextResponse.json({ error: 'problemId is required and must be a string' }, { status: 400 });
  }

  if (verification === 'verified') return NextResponse.json({ error: 'Verification is server managed' }, { status: 403 });
  if (submissionUrl != null && !/^https:\/\/leetcode\.com\/submissions\/detail\/\d+\/?$/.test(submissionUrl)) return NextResponse.json({error: 'Invalid submission URL'}, {status: 400});
  const safeStatus = VALID_STATUSES.includes(status ?? '') ? status : 'solved';
  const safeVerification = VALID_VERIFICATIONS.includes(verification ?? '') ? verification : 'manual';

  const { data, error } = await client.from('user_progress').upsert(
    {
      user_id: user.id,
      problem_id: problemId,
      status: safeStatus,
      verification: safeVerification,
      submission_url: submissionUrl ?? null,
      solved_at: safeStatus === 'solved' ? new Date().toISOString() : null,
    },
    { onConflict: 'user_id, problem_id' }
  ).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ progress: data });
}

