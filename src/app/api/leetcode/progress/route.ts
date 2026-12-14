import { NextRequest, NextResponse } from 'next/server';
import { fetchAllRows } from '@/lib/db/paginate';
import { isSubmissionUrl } from '@/lib/utils/validation';
import { createClient } from '@/lib/neon/server';

export async function POST(req: NextRequest) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId, problemSlug, status, verification, submissionUrl } = await req.json().catch(() => null) ?? {};

    if (!userId || typeof problemSlug !== 'string' || !/^[a-z0-9-]{1,200}$/.test(problemSlug)) {
      return NextResponse.json({ error: 'userId and problemSlug are required' }, { status: 400 });
    }

    if (userId !== user.id) {
      return NextResponse.json({ error: 'Cannot modify another user\'s progress' }, { status: 403 });
    }

    if (!['solved', 'skipped', 'pending', 'none'].includes(status)) return NextResponse.json({error: 'Invalid status'}, {status: 400});
    if (verification === 'verified') return NextResponse.json({error: 'Verification is server managed'}, {status: 403});
    if (submissionUrl != null && !isSubmissionUrl(submissionUrl)) return NextResponse.json({error: 'Invalid submission URL'}, {status: 400});
    const safeStatus = status === 'none' ? 'pending' : status;
    const safeVerification = safeStatus === 'solved' ? 'manual' : 'pending';

    const payload = {
      user_id: userId,
      problem_id: `leetcode:${problemSlug}`,
      status: safeStatus,
      verification: safeVerification,
      submission_url: submissionUrl ?? null,
      solved_at: safeStatus === 'solved' ? new Date().toISOString() : null,
    };

    const { error } = await client
      .from('user_progress')
      .upsert(payload, { onConflict: 'user_id, problem_id' });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (userId !== user.id) {
      return NextResponse.json({ error: 'Cannot view another user\'s progress' }, { status: 403 });
    }

    const data = await fetchAllRows<any>((from, to) => client
      .from('user_progress').select('*').eq('user_id', userId)
      .ilike('problem_id', 'leetcode:%').order('id').range(from, to));

    const progress: Record<string, { status: string; verification: string; submissionUrl?: string; solvedAt?: string }> = {};
    for (const r of data ?? []) {
      const slug = r.problem_id.replace('leetcode:', '');
      progress[slug] = {
        status: r.status,
        verification: r.verification,
        submissionUrl: r.submission_url,
        solvedAt: r.solved_at?.slice(0, 10),
      };
    }

    return NextResponse.json({ progress });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
