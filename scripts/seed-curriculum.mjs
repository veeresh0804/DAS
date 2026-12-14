import { decodeCatalog } from '../src/lib/curriculum/codec.ts';
// Upserts only available, validated curriculum records; never clears an existing bank.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { enrichProblems } from './curriculum-tools.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Set the replacement Supabase URL and server key in .env.local first');
const target = JSON.parse(readFileSync(new URL('../supabase/target.json',import.meta.url),'utf8'));
if (url !== target.apiUrl) throw new Error('Seeding is restricted to the replacement DAS project. Update .env.local to its URL and keys first.');
const db = createClient(url, key, {auth:{persistSession:false,autoRefreshToken:false}});
const problems = enrichProblems(decodeCatalog(JSON.parse(readFileSync(new URL('../src/lib/curriculum/problems-sorted.json',import.meta.url),'utf8'))));
for (let from = 0; from < problems.length; from += 200) {
  const rows = problems.slice(from,from+200).map(p=>({
    leetcode_id:p.id, title:p.title, slug:p.slug, difficulty:p.difficulty, topics:p.topics,
    companies:p.companies, acceptance_rate:p.acceptanceRate, paid_only:p.paidOnly,
    url:'https://leetcode.com/problems/' + p.slug + '/', tags:[],
  }));
  const {error} = await db.from('leetcode_problems').upsert(rows, {onConflict:'leetcode_id'});
  if (error) throw new Error('Curriculum seed failed: ' + error.message);
}
const {count,error} = await db.from('leetcode_problems').select('id',{head:true,count:'exact'});
if (error) throw new Error(error.message);
const preparation = problems.filter(p=>p.topics.includes('database') || p.topics.includes('shell'));
for (let from = 0; from < preparation.length; from += 200) {
  const rows = preparation.slice(from,from+200).map(p=>({
    source_id:p.id,title:p.title,slug:p.slug,difficulty:p.difficulty,
    url:'https://leetcode.com/problems/' + p.slug + '/',acceptance_rate:p.acceptanceRate,
    paid_only:p.paidOnly,topics:p.topics,companies:[],category:p.topics.includes('shell') ? 'shell' : 'database',
    importance:p.importance,sort_order:p.sortOrder,
  }));
  const {error} = await db.from('preparation_questions').upsert(rows,{onConflict:'slug,category'});
  if (error) throw new Error('Preparation seed failed: ' + error.message);
}
console.log('Seeded ' + problems.length + ' available curriculum records. Database bank contains ' + count + ' records.');
console.log('Seeded ' + preparation.length + ' database/shell preparation records.');
