import {readFileSync} from 'node:fs';
import {neon} from '@neondatabase/serverless';
import {decodeCatalog} from '../src/lib/curriculum/codec.ts';
const sql=neon(process.env.DATABASE_URL);
const problems=decodeCatalog(JSON.parse(readFileSync(new URL('../src/lib/curriculum/problems-sorted.json',import.meta.url),'utf8')));
for(let from=0;from<problems.length;from+=200){
  const rows=problems.slice(from,from+200).map(p=>({leetcode_id:p.id,title:p.title,slug:p.slug,difficulty:p.difficulty,topics:p.topics,companies:p.companies,acceptance_rate:p.acceptanceRate,paid_only:p.paidOnly,url:'https://leetcode.com/problems/'+p.slug+'/',tags:[]}));
  await sql.query(`insert into public.leetcode_problems(leetcode_id,title,slug,difficulty,topics,companies,acceptance_rate,paid_only,url,tags)
    select leetcode_id,title,slug,difficulty,topics,companies,acceptance_rate,paid_only,url,tags from jsonb_to_recordset($1::jsonb)
    as x(leetcode_id integer,title text,slug text,difficulty text,topics jsonb,companies jsonb,acceptance_rate real,paid_only boolean,url text,tags jsonb)
    on conflict(leetcode_id) do update set title=excluded.title,slug=excluded.slug,difficulty=excluded.difficulty,topics=excluded.topics,companies=excluded.companies,acceptance_rate=excluded.acceptance_rate,paid_only=excluded.paid_only,url=excluded.url`,[JSON.stringify(rows)]);
}
const prep=problems.filter(p=>p.topics.includes('database')||p.topics.includes('shell'));
for(let from=0;from<prep.length;from+=200){
  const rows=prep.slice(from,from+200).map(p=>({source_id:p.id,title:p.title,slug:p.slug,difficulty:p.difficulty,topics:p.topics,companies:[],acceptance_rate:p.acceptanceRate,paid_only:p.paidOnly,url:'https://leetcode.com/problems/'+p.slug+'/',category:p.topics.includes('shell')?'shell':'database',importance:p.importance,sort_order:p.sortOrder}));
  await sql.query(`insert into public.preparation_questions(source_id,title,slug,difficulty,topics,companies,acceptance_rate,paid_only,url,category,importance,sort_order)
    select source_id,title,slug,difficulty,topics,companies,acceptance_rate,paid_only,url,category,importance,sort_order from jsonb_to_recordset($1::jsonb)
    as x(source_id integer,title text,slug text,difficulty text,topics jsonb,companies jsonb,acceptance_rate real,paid_only boolean,url text,category text,importance text,sort_order integer)
    on conflict(slug,category) do update set title=excluded.title,difficulty=excluded.difficulty,topics=excluded.topics,acceptance_rate=excluded.acceptance_rate,paid_only=excluded.paid_only,importance=excluded.importance,sort_order=excluded.sort_order`,[JSON.stringify(rows)]);
}
console.log('Upserted '+problems.length+' problems and '+prep.length+' preparation questions. Existing user records were preserved.');
