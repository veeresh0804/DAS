// Creates disposable users, checks real RLS/trigger behavior, then removes only those users.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const expected = JSON.parse(readFileSync(new URL('../supabase/target.json',import.meta.url),'utf8')).apiUrl;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (url !== expected) throw new Error('Backend verification is restricted to the replacement DAS project. Configure its URL and keys first.');
if (!publicKey || !secretKey) throw new Error('Missing replacement project keys');
const options = {auth:{persistSession:false,autoRefreshToken:false}};
const admin = createClient(url,secretKey,options);
const user = createClient(url,publicKey,options);
const created = [];
function ok(result) { if (result.error) throw new Error(result.error.message); return result.data; }
try {
  const password = randomUUID() + randomUUID();
  const email = 'das-audit-' + randomUUID() + '@example.invalid';
  for (let i=0;i<2;i++) {
    const account = ok(await admin.auth.admin.createUser({email:i===0 ? email : 'das-audit-' + randomUUID() + '@example.invalid',password,email_confirm:true,user_metadata:{name:'Disposable audit fixture'}}));
    created.push(account.user.id);
  }
  ok(await user.auth.signInWithPassword({email,password}));
  const [id,otherId] = created;
  const profile = ok(await user.from('profiles').select('*').eq('id',id).single());
  assert.equal(profile.role,'student');
  assert.ok((await user.from('profiles').update({role:'admin'}).eq('id',id)).error,'Student must not edit role');
  assert.deepEqual(ok(await user.from('profiles').select('id').eq('id',otherId)),[],'Cross-user profile access');
  assert.ok((await user.from('user_progress').insert({user_id:id,problem_id:'audit:forged',status:'solved',verification:'verified'})).error,'Student must not claim verification');
  assert.ok((await user.from('user_progress').insert({user_id:otherId,problem_id:'audit:other',status:'solved',verification:'manual'})).error,'Cross-user progress write');
  const manual = ok(await user.from('user_progress').insert({user_id:id,problem_id:'audit:manual',status:'solved',verification:'manual'}).select().single());
  const changed = ok(await user.from('user_progress').update({solved_at:'2000-01-01T00:00:00Z'}).eq('id',manual.id).select().single());
  assert.equal(changed.solved_at,manual.solved_at,'Solve timestamp must be preserved');
  const trusted = ok(await admin.from('user_progress').insert({user_id:id,problem_id:'audit:trusted',status:'solved',verification:'verified'}).select().single());
  assert.ok((await user.from('user_progress').update({verification:'manual'}).eq('id',trusted.id)).error,'Verified record must be immutable');
  await Promise.all(['Arrays','Hashing'].map(async topic=>ok(await user.rpc('set_learned_topic',{topic,learned:true}))));
  const learned = ok(await user.from('profiles').select('learned_topics').eq('id',id).single());
  assert.ok(learned.learned_topics.includes('Arrays') && learned.learned_topics.includes('Hashing'),'Concurrent topic changes must both persist');
  ok(await user.from('bookmarks').insert({user_id:id,problem_id:'audit:bookmark'}));
  ok(await user.rpc('reset_learning_progress'));
  const remaining = ok(await user.from('user_progress').select('problem_id'));
  assert.deepEqual(remaining.map(p=>p.problem_id),['audit:trusted']);
  assert.equal(ok(await user.from('bookmarks').select('problem_id')).length,1,'Reset must preserve bookmarks');
  for (let i=0;i<5;i++) assert.equal(ok(await user.rpc('claim_verification')),true);
  assert.equal(ok(await user.rpc('claim_verification')),false,'Rate limit must persist in database');
  const publicDb = createClient(url,publicKey,options);
  const anonymousProfiles = await publicDb.from('profiles').select('id');
  assert.ok(anonymousProfiles.error || anonymousProfiles.data.length === 0,'Anonymous users must not read profiles');
  const bank = await publicDb.from('leetcode_problems').select('id',{count:'exact',head:true});
  ok(bank); assert.ok(bank.count >= 4000,'Full catalog must be seeded');
  console.log('Verified real signup trigger, RLS isolation, role protection, verification protection, timestamps, concurrent topic updates, reset, bookmarks, rate limit and public catalog access.');
} finally {
  for (const id of created) {
    const result = await admin.auth.admin.deleteUser(id);
    if (result.error) console.error('Could not remove a disposable audit user; cleanup is required.');
  }
}
