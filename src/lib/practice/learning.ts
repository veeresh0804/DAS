export const REVIEW_DAYS = [1, 3, 7, 14] as const;
export function nextReview(stage: number, confidence: number) {
  const nextStage = confidence <= 2 ? 0 : Math.min(3, stage + (confidence === 5 ? 2 : 1));
  return { stage: nextStage, days: REVIEW_DAYS[nextStage] };
}
export function dayInZone(date: Date, timeZone = 'Asia/Kolkata'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export function weekStart(day: string): string {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}
export interface PracticeProblem { slug:string; title:string; difficulty:string; curriculumTopic:string; prerequisites?:string[]; importance:string; paidOnly?:boolean }
export interface Review { problem_slug:string; due_at:string; stage:number; confidence:number }
function dailyOrder(value:string):number {
  let hash=2166136261;
  for(const char of value) hash=Math.imul(hash ^ char.charCodeAt(0),16777619);
  return hash>>>0;
}
export function dailyQueue<T extends PracticeProblem>(problems:T[],learned:Set<string>,solved:Set<string>,reviews:Review[],day:string,now=Date.now()) {
  const eligible=problems.filter(p=>!p.paidOnly&&(p.prerequisites??[]).every(t=>learned.has(t)));
  const bySlug=new Map(eligible.map(p=>[p.slug,p]));
  const due=reviews.filter(r=>solved.has(r.problem_slug)&&Date.parse(r.due_at)<=now&&bySlug.has(r.problem_slug))
    .sort((a,b)=>a.due_at.localeCompare(b.due_at)).slice(0,2)
    .map(r=>({...bySlug.get(r.problem_slug)!,reason:'Due for recall',review:true}));
  const topicSolves=new Map<string,number>();
  for(const p of problems)if(solved.has(p.slug))topicSolves.set(p.curriculumTopic,(topicSolves.get(p.curriculumTopic)??0)+1);
  const preferred=solved.size<5?'Easy':solved.size<30?'Medium':'Hard';
  const fresh=eligible.filter(p=>!solved.has(p.slug)).sort((a,b)=>
    Number(b.importance==='Core')-Number(a.importance==='Core') ||
    Number(b.difficulty===preferred)-Number(a.difficulty===preferred) ||
    (topicSolves.get(a.curriculumTopic)??0)-(topicSolves.get(b.curriculumTopic)??0) ||
    dailyOrder(day+a.slug)-dailyOrder(day+b.slug));
  return [...due,...fresh.slice(0,5-due.length).map(p=>({...p,reason:`${p.curriculumTopic} practice · ${p.difficulty}`,review:false}))];
}
