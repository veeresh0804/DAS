import { NextResponse } from 'next/server';
import { createClient } from '@/lib/neon/server';

export async function POST() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await client
    .from('profiles')
    .select('start_date')
    .eq('id', user.id)
    .single();

  if (profile?.start_date) {
    return NextResponse.json({ startDate: profile.start_date, alreadyStarted: true });
  }

  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await client
    .from('profiles')
    .update({ start_date: today })
    .eq('id', user.id)
    .select('start_date')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ startDate: data.start_date, alreadyStarted: false });
}
