// End-to-end checks against the running Next.js app and the branch's real Data API.
// Only disposable test identities are created. Their IDs are recorded for cleanup.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {neon} from '@neondatabase/serverless';
const base=process.env.TEST_BASE_URL || process.argv[2] || 'http://localhost:3000';
const origin=new URL(base).origin;
const sql=neon(process.env.DATABASE_URL);
const record=join(tmpdir(),'das-neon-disposable-users.json');
const previous=existsSync(record)?JSON.parse(readFileSync(record,'utf8')):null;
const ids=[];
function session(){
 const cookies=new Map();
 return async(path,method='GET',body)=>{
  const response=await fetch(base+path,{method,redirect:'manual',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; ')},body:body?JSON.stringify(body):undefined});
  for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
  const data=await response.json().catch(()=>null);
  return {status:response.status,data,response};
 };
}
const check=(name)=>console.log('PASS '+name);
const request=session();
const password=randomUUID()+randomUUID();
const email='das-test-'+randomUUID()+'@example.invalid';
try{
 const signup=await request('/api/auth/sign-up/email','POST',{name:'DSA migration test',email,password});
 assert.equal(signup.status,200,'Signup: '+JSON.stringify(signup.data));
 const id=signup.data.user.id;ids.push(id);check('email signup');
 const profile=await request('/api/account/profile');
 assert.equal(profile.status,200,'Profile: '+JSON.stringify(profile.data));
 assert.equal(profile.data.profile.role,'student');check('server session and profile bootstrap');
 const tokenResult=await request('/api/auth/token');
 assert.equal(tokenResult.status,200);assert.ok(tokenResult.data.token);
 const api=async(path,method='GET',body)=>{
  const response=await fetch(process.env.NEON_DATA_API_URL+'/'+path,{method,headers:{Authorization:'Bearer '+tokenResult.data.token,...(body?{'Content-Type':'application/json'}:{}),Prefer:'return=representation'},body:body?JSON.stringify(body):undefined});
  return {status:response.status,data:await response.json().catch(()=>null)};
 };
 const escalate=await api('profiles?id=eq.'+id,'PATCH',{role:'admin'});
 assert.ok(escalate.status>=400,'Role update must fail');check('role escalation denied');
 const forged=await api('user_progress','POST',{user_id:id,problem_id:'leetcode:two-sum',status:'solved',verification:'verified'});
 assert.ok(forged.status>=400,'Forged verification must fail');check('direct verification forgery denied');
 const save=await request('/api/leetcode/progress','POST',{userId:id,problemSlug:'two-sum',status:'solved',verification:'manual'});
 assert.equal(save.status,200,'Manual save: '+JSON.stringify(save.data));
 const saved=await request('/api/leetcode/progress?userId='+id);
 assert.equal(saved.data.progress['two-sum'].status,'solved');check('manual progress round-trip');
 const original=await sql.query('select solved_at from user_progress where user_id=$1 and problem_id=$2',[id,'leetcode:two-sum']);
 await api('user_progress?user_id=eq.'+id,'PATCH',{solved_at:'2000-01-01T00:00:00Z'});
 const after=await sql.query('select solved_at from user_progress where user_id=$1 and problem_id=$2',[id,'leetcode:two-sum']);
 assert.equal(new Date(after[0].solved_at).toISOString(),new Date(original[0].solved_at).toISOString());check('original solve date preserved');
 await Promise.all(['Arrays','Hashing'].map(async topic=>{const r=await api('rpc/set_learned_topic','POST',{topic,learned:true});assert.equal(r.status,200,'Topic update: '+JSON.stringify(r.data));}));
 const topics=await api('profiles?id=eq.'+id+'&select=learned_topics');
 assert.ok(topics.data[0].learned_topics.includes('Arrays')&&topics.data[0].learned_topics.includes('Hashing'));check('concurrent topic updates preserved');
 const java=await api('java_topic_progress','POST',{user_id:id,topic_id:'migration-check',status:'learning',confidence:3});
 assert.equal(java.status,201,'Roadmap: '+JSON.stringify(java.data));check('Java roadmap persistence');
 const bookmark=await api('bookmarks','POST',{user_id:id,problem_id:'leetcode:two-sum'});assert.equal(bookmark.status,201);check('bookmarks persistence');
 const other=session();const second=await other('/api/auth/sign-up/email','POST',{name:'DSA migration test',email:'das-test-'+randomUUID()+'@example.invalid',password});
 assert.equal(second.status,200);ids.push(second.data.user.id);await other('/api/account/profile');
 const cross=await api('profiles?id=eq.'+ids[1]);assert.deepEqual(cross.data,[]);
 const crossWrite=await api('user_progress','POST',{user_id:ids[1],problem_id:'leetcode:two-sum',status:'solved',verification:'manual'});assert.ok(crossWrite.status>=400);check('cross-user reads and writes denied');
 const admin=await request('/api/admin/stats');assert.equal(admin.status,403);check('admin endpoint denied to student');
 await sql.query("insert into user_progress(user_id,problem_id,status,verification) values($1,'audit:trusted','solved','verified')",[id]);
 const reset=await api('rpc/reset_learning_progress','POST',{});assert.ok(reset.status<300,'Reset: '+JSON.stringify(reset.data));
 const remaining=await api('user_progress?user_id=eq.'+id);assert.deepEqual(remaining.data.map(p=>p.problem_id),['audit:trusted']);
 assert.equal((await api('bookmarks?user_id=eq.'+id)).data.length,1);check('transactional reset preserves trusted solves and bookmarks');
 const publicList=await request('/api/leetcode/problems?pageSize=1');assert.equal(publicList.data.total,4114);
 const prep=await request('/api/preparation?category=database&pageSize=1');assert.ok(prep.data.total>300);check('complete catalog and preparation APIs');
 const out=await request('/api/auth/sign-out','POST',{});assert.equal(out.status,200);
 assert.equal((await request('/api/account/profile')).status,401);
 const protectedPage=await request('/dashboard');assert.equal(protectedPage.status,307);check('sign-out and protected route');
 assert.equal((await request('/api/auth/sign-in/email','POST',{email,password:'wrong-password'})).status,401);check('wrong password rejected');
 assert.equal((await request('/api/auth/sign-in/email','POST',{email,password})).status,200);
 assert.equal((await request('/api/account/profile')).status,200);check('sign-in and restored session');
 console.log('All live Neon checks passed.');
}finally{
 writeFileSync(join(tmpdir(),'das-neon-disposable-users.json'),JSON.stringify({branch:process.env.NEON_BRANCH_ID,ids:[...(previous?.branch===process.env.NEON_BRANCH_ID?previous.ids:[]),...ids]}));
}
