
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/neon/server';
import { sql } from '@/lib/neon/database';

export async function GET() {
  // Auth check: require logged-in user
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Role check: require admin
  const { data: profile } = await client
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const profiles = await sql.query('select id, name from public.profiles order by id');

  const studentIds = profiles?.map((p) => p.id) || [];

  const progress = await sql.query('select user_id, status, verification, problem_id from public.user_progress order by id');

  const stats = studentIds.map((id) => {
    const userProgress = (progress || []).filter((p) => p.user_id === id);
    const solved = userProgress.filter((p) => p.status === 'solved');
    const verified = solved.filter((p) => p.verification === 'verified');
    return {
      userId: id,
      name: profiles?.find((p) => p.id === id)?.name || 'Unknown',
      totalSolved: solved.length,
      verifiedSolved: verified.length,
    };
  });

  const avgSolved = stats.length > 0
    ? Math.round(stats.reduce((a, s) => a + s.totalSolved, 0) / stats.length)
    : 0;

  return NextResponse.json({ students: stats, avgSolved });
}

