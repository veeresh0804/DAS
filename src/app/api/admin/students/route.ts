
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/neon/server';
import { sql } from '@/lib/neon/database';

export async function GET() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await client
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const profiles = await sql.query('select id, name, leetcode_username, role, start_date from public.profiles order by id');

  const allProgress = await sql.query('select user_id, status, solved_at, verification from public.user_progress order by id');

  const students = (profiles || []).map((p) => {
    const userProgress = (allProgress || []).filter((r) => r.user_id === p.id);
    const solved = userProgress.filter((r) => r.status === 'solved');

    const dates = solved
      .filter((r) => r.solved_at)
      .map((r) => r.solved_at.slice(0, 10))
      .sort();
    let streak = 0;
    if (dates.length > 0) {
      let run = 1;
      for (let i = 1; i < dates.length; i++) {
        const prev = new Date(dates[i - 1]);
        const curr = new Date(dates[i]);
        const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        if (diff === 1) run++;
        else { streak = Math.max(streak, run); run = 1; }
      }
      streak = Math.max(streak, run);
    }

    const startDate = p.start_date || '2026-06-01';
    const now = new Date();
    const start = new Date(startDate);
    const dayNum = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const expectedSolved = Math.round(dayNum * 0.8);

    return {
      id: p.id,
      name: p.name,
      totalSolved: solved.length,
      verifiedSolved: solved.filter(r => r.verification === 'verified').length,
      currentDay: dayNum,
      streak,
      isOnPace: solved.length >= expectedSolved,
    };
  });

  return NextResponse.json({ students });
}
