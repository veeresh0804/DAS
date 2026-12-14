import { auth } from '@/lib/neon/auth-server';
import { sql, ensureProfile } from '@/lib/neon/database';
import packed from '@/lib/curriculum/problems-sorted.json';
import { decodeCatalog } from '@/lib/curriculum/codec';
import { dailyQueue, dayInZone, nextReview, weekStart } from '@/lib/practice/learning';
import type { Review } from '@/lib/practice/learning';

const catalog=decodeCatalog(packed);
const bySlug=new Map(catalog.map(p=>[p.slug,p]));
class InputError extends Error {}
function integer(value:unknown,min:number,max:number) {
  if(typeof value!=='number'||!Number.isInteger(value)||value<min||value>max)throw new InputError(`Enter a whole number from ${min} to ${max}.`);
  return value;
}
function text(value:unknown) {
  if(typeof value!=='string'||value.length>4000)throw new InputError('Each note field must contain at most 4,000 characters.');
  return value.trim();
}
function problemSlug(value:unknown) {
  if(typeof value!=='string'||!bySlug.has(value))throw new InputError('Select a problem from the catalog.');
  return value;
}
function zone(value:string|null) {
  const timeZone=value||'Asia/Kolkata';
  try{dayInZone(new Date(),timeZone);}catch{throw new InputError('Invalid time zone.');}
  return timeZone;
}
async function identity() {
  const {data,error}=await auth.getSession();
  if(error||!data?.user)return null;
  await ensureProfile(data.user);
  return data.user.id;
}
const failure=(error:unknown)=>{
  if(!(error instanceof InputError))console.error('Practice operation failed',error instanceof Error?error.message:'Unknown error');
  return Response.json({error:error instanceof InputError?error.message:'Could not save or load practice data. Please retry.'},{status:error instanceof InputError?400:500});
};
export async function GET(request:Request) {
  try {
    const id=await identity();if(!id)return Response.json({error:'Please sign in.'},{status:401});
    const params=new URL(request.url).searchParams;
    if(params.has('search')) {
      const q=(params.get('search')??'').trim().toLowerCase().slice(0,100);
      return Response.json({problems:q?catalog.filter(p=>p.title.toLowerCase().includes(q)||p.slug.includes(q)).slice(0,20):[]},{headers:{'Cache-Control':'no-store'}});
    }
    const timeZone=zone(params.get('tz')),day=dayInZone(new Date(),timeZone),week=weekStart(day);
    const selected=params.has('slug')?problemSlug(params.get('slug')):null;
    const [profiles,progress,reviews,notes,selectedNotes,goals,counts,attempts,active] = await Promise.all([
      sql.query('select learned_topics from public.profiles where id=$1',[id]),
      sql.query("select substring(problem_id from 10) slug from public.user_progress where user_id=$1 and status='solved' and problem_id like 'leetcode:%'",[id]),
      sql.query('select problem_slug,due_at,stage,confidence,reviewed_at from public.problem_reviews where user_id=$1 order by due_at',[id]),
      sql.query('select problem_slug,approach,mistake,edge_case,takeaway,confidence,updated_at from public.problem_notes where user_id=$1 order by updated_at desc limit 30',[id]),
      selected?sql.query('select problem_slug,approach,mistake,edge_case,takeaway,confidence,updated_at from public.problem_notes where user_id=$1 and problem_slug=$2',[id,selected]):Promise.resolve([]),
      sql.query('select solve_target,topic_target from public.weekly_learning_goals where user_id=$1 and week_start=$2',[id,week]),
      sql.query(`select (select count(*)::int from public.user_progress where user_id=$1 and status='solved' and problem_id like 'leetcode:%' and solved_at >= ($2::date::timestamp at time zone $3) and solved_at < (($2::date+7)::timestamp at time zone $3)) solved,
        (select count(distinct topic)::int from public.learned_topic_events where user_id=$1 and learned_at >= ($2::date::timestamp at time zone $3) and learned_at < (($2::date+7)::timestamp at time zone $3)) topics`,[id,week,timeZone]),
      sql.query('select * from public.coding_interviews where user_id=$1 and finished_at is not null order by started_at desc limit 10',[id]),
      sql.query('select * from public.coding_interviews where user_id=$1 and finished_at is null',[id]),
    ]);
    const learned=new Set<string>(profiles[0]?.learned_topics??[]),solved=new Set<string>(progress.map(p=>p.slug));
    const validReviews=(reviews as Review[]).filter(r=>bySlug.has(r.problem_slug)&&solved.has(r.problem_slug));
    const withProblem=(row:object)=>({...row,problem:bySlug.get((row as {problem_slug:string}).problem_slug)});
    return Response.json({day,week,timeZone,topics:[...new Set(catalog.map(p=>p.curriculumTopic))],
      queue:dailyQueue(catalog,learned,solved,validReviews,day),
      notes:notes.filter(n=>bySlug.has(n.problem_slug)).map(withProblem),selectedNote:selectedNotes[0]??null,selectedProblem:selected?bySlug.get(selected):null,
      reviews:validReviews.slice(0,30).map(withProblem),reviewCount:validReviews.filter(r=>Date.parse(r.due_at)<=Date.now()).length,
      goals:{solve_target:5,topic_target:2,...goals[0],...counts[0]},
      attempts:attempts.map(withProblem),activeAttempt:active[0]?withProblem(active[0]):null,
    },{headers:{'Cache-Control':'no-store'}});
  }catch(error){return failure(error);}
}
export async function POST(request:Request) {
  try {
    const origin=request.headers.get('origin');
    if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'Invalid origin.'},{status:403});
    if(!request.headers.get('content-type')?.includes('application/json'))throw new InputError('Expected JSON.');
    const source=await request.text();if(source.length>24000)throw new InputError('Request too large.');
    let body;try{body=JSON.parse(source);}catch{throw new InputError('Invalid JSON.');}
    if(!body||typeof body!=='object'||Array.isArray(body))throw new InputError('Invalid request.');
    const id=await identity();if(!id)return Response.json({error:'Please sign in.'},{status:401});
    if(body.action==='note') {
      const slug=problemSlug(body.slug),confidence=integer(body.confidence,1,5);
      await sql.query(`insert into public.problem_notes(user_id,problem_slug,approach,mistake,edge_case,takeaway,confidence)
        values($1,$2,$3,$4,$5,$6,$7) on conflict(user_id,problem_slug) do update set approach=excluded.approach,mistake=excluded.mistake,edge_case=excluded.edge_case,takeaway=excluded.takeaway,confidence=excluded.confidence,updated_at=now()`,[id,slug,text(body.approach),text(body.mistake),text(body.edge_case),text(body.takeaway),confidence]);
    }else if(body.action==='review') {
      const slug=problemSlug(body.slug),confidence=integer(body.confidence,1,5);
      const rows=await sql.query('select stage,due_at from public.problem_reviews where user_id=$1 and problem_slug=$2 and due_at<=now()',[id,slug]);
      if(!rows.length)throw new InputError('This review is not due. Refresh your review list.');
      const next=nextReview(rows[0].stage,confidence);
      const updated=await sql.query(`update public.problem_reviews set stage=$3,confidence=$4,reviewed_at=now(),due_at=now()+make_interval(days=>$5)
        where user_id=$1 and problem_slug=$2 and stage=$6 and due_at<=now() returning problem_slug`,[id,slug,next.stage,confidence,next.days,rows[0].stage]);
      if(!updated.length)throw new InputError('This review was already completed. Refresh your list.');
    }else if(body.action==='goals') {
      const week=weekStart(dayInZone(new Date(),zone(body.timeZone)));
      await sql.query(`insert into public.weekly_learning_goals(user_id,week_start,solve_target,topic_target) values($1,$2,$3,$4)
        on conflict(user_id,week_start) do update set solve_target=excluded.solve_target,topic_target=excluded.topic_target`,[id,week,integer(body.solveTarget,1,100),integer(body.topicTarget,1,36)]);
    }else if(body.action==='startInterview') {
      const minutes=integer(body.minutes,5,120);
      if(!['Easy','Medium','Hard'].includes(body.difficulty)||typeof body.topic!=='string')throw new InputError('Select a topic and difficulty.');
      const [profile,progress,history,active]=await Promise.all([
        sql.query('select learned_topics from public.profiles where id=$1',[id]),
        sql.query("select substring(problem_id from 10) slug from public.user_progress where user_id=$1 and status='solved'",[id]),
        sql.query('select problem_slug from public.coding_interviews where user_id=$1 order by started_at desc limit 20',[id]),
        sql.query('select id from public.coding_interviews where user_id=$1 and finished_at is null',[id]),
      ]);
      if(active.length)throw new InputError('Finish your current interview before starting another.');
      const learned=new Set<string>(profile[0]?.learned_topics??[]),solved=new Set(progress.map(p=>p.slug)),recent=new Set(history.map(p=>p.problem_slug));
      const pool=catalog.filter(p=>!p.paidOnly&&p.difficulty===body.difficulty&&(body.topic==='all'||p.curriculumTopic===body.topic)&&(p.prerequisites??[]).every(t=>learned.has(t)));
      pool.sort((a,b)=>Number(solved.has(a.slug))-Number(solved.has(b.slug))||Number(recent.has(a.slug))-Number(recent.has(b.slug))||a.id-b.id);
      if(!pool.length)throw new InputError('No unlocked problems match. Learn the required topics or choose another filter.');
      await sql.query('insert into public.coding_interviews(user_id,problem_slug,duration_minutes) values($1,$2,$3)',[id,pool[0].slug,minutes]);
    }else if(body.action==='finishInterview') {
      if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id))throw new InputError('Invalid interview.');
      if(!['solved','partial','stuck'].includes(body.outcome))throw new InputError('Select your result.');
      const updated=await sql.query(`update public.coding_interviews set finished_at=now(),hints_used=$3,confidence=$4,outcome=$5,reflection=$6
        where user_id=$1 and id=$2 and finished_at is null returning id`,[id,body.id,integer(body.hintsUsed,0,20),integer(body.confidence,1,5),body.outcome,text(body.reflection)]);
      if(!updated.length)throw new InputError('Interview already finished or unavailable.');
    }else throw new InputError('Unknown practice action.');
    return Response.json({ok:true});
  }catch(error){return failure(error);}
}
