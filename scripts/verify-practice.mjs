// Run on the isolated feature branch. Creates only recorded disposable fixtures.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';import {tmpdir} from 'node:os';
import {neon} from '@neondatabase/serverless';
if(process.env.NEON_BRANCH_ID!=='br-lively-cell-azlr2da6'&&!(process.env.NEON_BRANCH_ID==='br-floral-rice-azkbu78b'&&process.argv.includes('--production')))throw Error('Run against the feature branch, or explicitly pass --production for disposable production smoke tests.');
const base=process.argv[2]??'http://localhost:3013',sql=neon(process.env.DATABASE_URL),ids=[];
const record=join(tmpdir(),'das-neon-disposable-users.json');
const previous=existsSync(record)?JSON.parse(readFileSync(record,'utf8')):null;
function session(){const cookies=new Map();return async(path,body)=>{
  const response=await fetch(base+path,{method:body?'POST':'GET',redirect:'manual',headers:{Origin:new URL(base).origin,Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  for(const c of response.headers.getSetCookie()){const pair=c.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
  return {status:response.status,data:await response.json().catch(()=>null)};
};}
const a=session(),b=session(),pass=name=>console.log('PASS '+name);
async function create(request){const r=await request('/api/auth/sign-up/email',{name:'DSA migration test',email:'das-test-'+randomUUID()+'@example.invalid',password:randomUUID()+randomUUID()});assert.equal(r.status,200,JSON.stringify(r.data));ids.push(r.data.user.id);assert.equal((await request('/api/account/profile')).status,200);return r.data.user.id;}
try {
  assert.equal((await session()('/api/practice')).status,401);pass('anonymous practice access denied');
  const id=await create(a);await create(b);
  const practice=body=>a('/api/practice',body),load=()=>a('/api/practice?tz=Asia%2FKolkata');
  assert.equal((await practice({action:'note',slug:'two-sum',approach:'Hash map',mistake:'Used the same index twice',edge_case:'Duplicates',takeaway:'Check complement before insert',confidence:2})).status,200);
  assert.equal((await a('/api/practice?slug=two-sum')).data.selectedNote.takeaway,'Check complement before insert');
  assert.equal((await b('/api/practice?slug=two-sum')).data.selectedNote,null);pass('notebook persistence and account isolation');
  assert.equal((await practice({action:'note',slug:'two-sum',approach:'x'.repeat(4001),mistake:'',edge_case:'',takeaway:'',confidence:3})).status,400);pass('note validation rejects oversized data');
  await sql.query("update public.profiles set learned_topics='{\"Java Basics\",\"Arrays\"}' where id=$1",[id]);
  assert.equal((await practice({action:'goals',solveTarget:7,topicTarget:3,timeZone:'Asia/Kolkata'})).status,200);
  const data=(await load()).data;assert.equal(data.goals.solve_target,7);assert.equal(data.goals.topics,2);assert.ok(data.queue.length<=5&&data.queue.length>0);pass('goals track new topics and daily queue loads');
  assert.equal((await a('/api/leetcode/progress',{userId:id,problemSlug:'two-sum',status:'solved',verification:'manual'})).status,200);
  assert.ok((await load()).data.reviews.some(r=>r.problem_slug==='two-sum'));assert.equal((await load()).data.goals.solved,1);pass('solve schedules recall and advances weekly goal');
  assert.equal((await practice({action:'review',slug:'two-sum',confidence:5})).status,400);pass('future review cannot be completed early');
  await sql.query("update public.problem_reviews set due_at=now()-interval '1 hour' where user_id=$1 and problem_slug='two-sum'",[id]);
  const results=await Promise.all([practice({action:'review',slug:'two-sum',confidence:2}),practice({action:'review',slug:'two-sum',confidence:2})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
  const scheduled=(await load()).data.reviews.find(r=>r.problem_slug==='two-sum');assert.equal(scheduled.stage,0);assert.ok(Date.parse(scheduled.due_at)>Date.now()+23*3600000);pass('recall reschedules atomically and weak confidence returns to one day');
  assert.equal((await practice({action:'startInterview',topic:'all',difficulty:'Easy',minutes:30})).status,200);
  const active=(await load()).data.activeAttempt;assert.ok(active.id);assert.equal((await load()).data.activeAttempt.started_at,active.started_at);
  assert.equal((await practice({action:'startInterview',topic:'all',difficulty:'Easy',minutes:30})).status,400);pass('interview timer persists and prevents duplicate active sessions');
  const finish={action:'finishInterview',id:active.id,hintsUsed:2,confidence:3,outcome:'partial',reflection:'Check edge cases first'};
  assert.equal((await b('/api/practice',finish)).status,400);assert.equal((await practice(finish)).status,200);assert.equal((await practice(finish)).status,400);
  const finished=(await load()).data;assert.equal(finished.activeAttempt,null);assert.equal(finished.attempts[0].hints_used,2);assert.equal(finished.attempts[0].reflection,finish.reflection);pass('interview self-assessment persistence and account isolation');
  assert.equal((await practice({action:'goals',solveTarget:0,topicTarget:40,timeZone:'Invalid/Zone'})).status,400);pass('invalid goal and time zone rejected');
  const grants=await sql.query("select has_table_privilege('authenticated','public.problem_notes','select') allowed");assert.equal(grants[0].allowed,false);pass('private feature tables are not exposed through the Data API');
  console.log('All practice feature checks passed.');
} finally {writeFileSync(record,JSON.stringify({branch:process.env.NEON_BRANCH_ID,ids:[...(previous?.branch===process.env.NEON_BRANCH_ID?previous.ids:[]),...ids]}));}
