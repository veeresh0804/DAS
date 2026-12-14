import 'server-only';
import { neon } from '@neondatabase/serverless';
export const sql = neon(process.env.DATABASE_URL!);
export async function ensureProfile(user:{id:string; name?:string; email?:string}) {
  await sql.transaction([
    sql.query('insert into public.profiles(id,name) values($1,$2) on conflict(id) do nothing',[user.id,user.name || user.email?.split('@')[0] || 'Student']),
    sql.query('insert into public.streaks(user_id) values($1) on conflict(user_id) do nothing',[user.id]),
  ]);
}
