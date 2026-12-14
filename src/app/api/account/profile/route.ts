import {createClient} from '@/lib/neon/server';
export async function GET() {
  const db = await createClient();
  const {data:{user}} = await db.auth.getUser();
  if(!user) return Response.json({error:'Unauthorized'},{status:401});
  const {data,error} = await db.from('profiles').select('id,name,leetcode_username,role,start_date').eq('id',user.id).single();
  if(error) return Response.json({error:'Could not load profile'},{status:500});
  return Response.json({profile:{id:data.id,email:user.email,name:data.name,leetcodeUsername:data.leetcode_username || undefined,role:data.role,startDate:data.start_date}});
}
