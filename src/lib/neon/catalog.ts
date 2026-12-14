import 'server-only';
import {sql} from './database';
export async function queryCatalog(table:'leetcode_problems'|'preparation_questions', filters:{search?:string;difficulty?:string;topic?:string;category?:string},page:number,pageSize:number) {
  const conditions:string[]=[];
  const values:unknown[]=[];
  const add=(condition:string,value:unknown)=>{values.push(value);conditions.push(condition.replace('?', '$'+values.length));};
  if(filters.search)add("title ilike ?",'%'+filters.search.replace(/[\\%_]/g,'\\$&')+'%');
  if(filters.difficulty)add('difficulty = ?',filters.difficulty);
  if(filters.topic)add('topics @> ?::jsonb',JSON.stringify([filters.topic]));
  if(table==='preparation_questions'&&filters.category)add('category = ?',filters.category);
  const where=conditions.length?' where '+conditions.join(' and '):'';
  const order=table==='leetcode_problems'?'leetcode_id':'sort_order';
  const [rows,counts]=await Promise.all([
    sql.query(`select * from public.${table}${where} order by ${order}, id limit $${values.length+1} offset $${values.length+2}`,[...values,pageSize,(page-1)*pageSize]),
    sql.query(`select count(*)::int as total from public.${table}${where}`,values),
  ]);
  return {rows,total:Number(counts[0].total)};
}
