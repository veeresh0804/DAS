import {sql} from '@/lib/neon/database';
export async function GET(){try{const rows=await sql.query("select distinct jsonb_array_elements_text(topics) as topic from public.leetcode_problems order by topic");return Response.json({topics:rows.map(row=>row.topic)});}catch{return Response.json({error:'Could not load topics'},{status:500});}}
