'use client';

import {useCallback,useEffect,useState} from 'react';
import type {CSSProperties,FormEvent,ReactNode} from 'react';
import Link from 'next/link';
import {useAuth} from '@/lib/hooks/useAuth';
import type {PracticeData,ProblemNote,CodingAttempt} from '@/lib/practice/types';
import type {PracticeProblem} from '@/lib/practice/learning';

const panel:CSSProperties={padding:'var(--space-5)',border:'2px solid var(--color-border-muted)',borderRadius:12,background:'var(--color-surface-panel)',marginBottom:'var(--space-4)'};
const input:CSSProperties={width:'100%',padding:10,border:'1px solid var(--color-border-muted)',borderRadius:6,background:'var(--color-surface-panel)',color:'var(--color-text-primary)',font:'inherit',minHeight:44};
const grid:CSSProperties={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:16};
const link:CSSProperties={color:'var(--color-text-primary)',textDecoration:'underline',fontWeight:700};
function Action({children,disabled,type='button',onClick}:{children:ReactNode;disabled?:boolean;type?:'button'|'submit';onClick?:()=>void}) {
  return <button type={type} disabled={disabled} onClick={onClick} onMouseEnter={e=>{e.currentTarget.style.background='var(--color-surface-muted)';}} onMouseLeave={e=>{e.currentTarget.style.background='var(--color-surface-panel)';}} style={{...input,width:'auto',cursor:disabled?'wait':'pointer',fontWeight:700,opacity:disabled?0.6:1}}>{children}</button>;
}
function Field({label,children}:{label:string;children:ReactNode}) {
  return <label style={{display:'grid',gap:6,marginBottom:12}}><span style={{fontWeight:700}}>{label}</span>{children}</label>;
}
function Confidence({value,onChange}:{value:number;onChange:(value:number)=>void}) {
  return <Field label="Recall confidence"><select style={input} value={value} onChange={e=>onChange(Number(e.target.value))}>{['1 — Could not recall','2 — Needed substantial help','3 — Recalled with effort','4 — Mostly independent','5 — Explained confidently'].map((label,i)=><option key={i} value={i+1}>{label}</option>)}</select></Field>;
}
function ProblemLinks({problem}:{problem:PracticeProblem}) {
  return <div style={{display:'flex',gap:16,flexWrap:'wrap',margin:'12px 0'}}><a style={link} href={'https://leetcode.com/problems/'+problem.slug+'/'} target="_blank" rel="noopener noreferrer">Open on LeetCode ↗</a><Link style={link} href={'/notebook?problem='+encodeURIComponent(problem.slug)}>Problem notes</Link></div>;
}
type Save=(body:Record<string,unknown>,message:string)=>Promise<boolean>;

export default function PracticeWorkspace({mode='today'}:{mode?:'today'|'notebook'|'reviews'|'interview'}) {
  const {user,loading:authLoading}=useAuth();
  const [data,setData]=useState<PracticeData|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const [slug,setSlug]=useState(''),[version,setVersion]=useState(0);
  const [loadedFor,setLoadedFor]=useState('');
  function selectProblem(value:string) {
    setSlug(value);
    const url=new URL(window.location.href);url.searchParams.set('problem',value);
    window.history.replaceState(null,'',url);
  }
  const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(()=>{setSlug(new URLSearchParams(window.location.search).get('problem')??'');},[]);
  useEffect(()=>{
    if(!user?.id)return;
    const controller=new AbortController();setLoading(true);setError('');
    const query=new URLSearchParams({tz:timeZone});if(slug)query.set('slug',slug);
    fetch('/api/practice?'+query,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      const result=await response.json();if(!response.ok)throw Error(result.error);setData(result);setLoadedFor(user.id);
    }).catch(e=>{if(!controller.signal.aborted)setError(e.message??'Could not load practice.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[user?.id,slug,version,timeZone]);
  const save:Save=useCallback(async(body,message)=>{
    setBusy(true);setError('');setNotice('');
    try{const response=await fetch('/api/practice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw Error(result.error);setNotice(message);setVersion(v=>v+1);return true;}
    catch(e){setError(e instanceof Error?e.message:'Could not save. Please retry.');return false;}
    finally{setBusy(false);}
  },[]);
  async function markSolved(problem:PracticeProblem) {
    setBusy(true);setError('');setNotice('');
    try{const response=await fetch('/api/leetcode/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user?.id,problemSlug:problem.slug,status:'solved',verification:'manual'})});if(!response.ok)throw Error('Could not save your solve. Please retry.');setVersion(v=>v+1);setNotice('Solve saved. Your first recall review is scheduled for tomorrow.');}
    catch(e){setError(e instanceof Error?e.message:'Could not save solve.');}finally{setBusy(false);}
  }
  const titles={today:'Daily practice',notebook:'Mistake notebook',reviews:'Problem recall',interview:'Coding interview practice'};
  return <section style={{maxWidth:1050,margin:'0 auto',paddingBottom:80,color:'var(--color-text-primary)'}}>
    {mode==='reviews'?<h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>{titles[mode]}</h2>:<h1 style={{fontSize:28,fontWeight:800,fontFamily:"var(--font-family-display)",marginBottom:12}}>{titles[mode]}</h1>}
    <nav aria-label="Practice sections" style={{display:'flex',gap:18,flexWrap:'wrap',marginBottom:24}}>{[['/practice','Daily queue'],['/notebook','Mistake notebook'],['/revision','Revisions'],['/interview/coding','Coding interview']].map(([href,label])=><Link key={href} href={href} style={link}>{label}</Link>)}</nav>
    {error&&<p role="alert" style={{color:'var(--color-danger)'}}>{error} <Action onClick={()=>setVersion(v=>v+1)}>Retry loading</Action></p>}
    {notice&&<p role="status">{notice}</p>}
    {authLoading||((!data||loadedFor!==user?.id)&&loading&&user)?<p role="status">Loading practice…</p>:!user?<p>Please sign in to save your learning.</p>:data&&loadedFor===user.id&&<>
      {mode==='today'&&<>
        <WeeklyGoals key={data.week+data.goals.solve_target+':'+data.goals.topic_target} data={data} save={save} busy={busy||loading}/>
        <div style={panel}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Your next five</h2><p>Due reviews come first, followed by unlocked problems matched to your experience and less-practiced topics. Paid problems are excluded.</p><p>{data.day} · {data.timeZone}</p>
          {!data.queue.length&&<p>No eligible problems yet. <Link href="/my-topics" style={link}>Select your learned topics</Link> to unlock practice.</p>}
          <div style={grid}>{data.queue.map(p=><article key={p.slug} style={panel}><h3 style={{fontSize:17,fontWeight:800,marginBottom:8}}>{p.title}</h3><p>{p.reason}</p><ProblemLinks problem={p}/>{p.review?<Link style={link} href="/revision">Review and rate recall →</Link>:<Action disabled={busy||loading} onClick={()=>markSolved(p)}>Mark solved manually</Action>}</article>)}</div>
        </div>
        <p>{data.reviewCount} problem reviews due. <Link style={link} href="/revision">Open your revisions</Link>.</p>
      </>}
      {mode==='notebook'&&<Notebook data={data} select={selectProblem} save={save} busy={busy||loading}/>}
      {mode==='reviews'&&<><p>Solved problems are scheduled after one day, then at 3, 7 and 14-day intervals. Low recall returns to one day; confidence 5 advances faster. Future reviews cannot be completed early.</p><p>{data.reviewCount} due · showing the next {data.reviews.length} scheduled reviews.</p>{!data.reviews.length&&<p>Solve a problem to schedule your first review.</p>}{data.reviews.map(review=><ReviewCard key={review.problem_slug+review.due_at} review={review} save={save} busy={busy||loading}/>)}</>}
      {mode==='interview'&&<CodingInterview data={data} save={save} busy={busy||loading}/>}
    </>}
  </section>;
}
function WeeklyGoals({data,save,busy}:{data:PracticeData;save:Save;busy:boolean}) {
  const [solves,setSolves]=useState(data.goals.solve_target),[topics,setTopics]=useState(data.goals.topic_target);
  return <section style={panel}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>This week’s learning goals</h2><p>Week starting {data.week}. Solves count once; topic progress counts distinct topics newly marked learned this week, from when tracking was enabled.</p>
    <div style={grid}>{[['Problems solved',data.goals.solved,data.goals.solve_target],['Topics learned',data.goals.topics,data.goals.topic_target]].map(([label,count,target])=><div key={label}><strong>{label}: {count} / {target}</strong><progress aria-label={String(label)} max={Number(target)} value={Math.min(Number(count),Number(target))} style={{display:'block',width:'100%',margin:'12px 0',accentColor:'var(--color-accent-green)'}}/>{Number(count)>=Number(target)&&<span>Goal reached!</span>}</div>)}</div>
    <form onSubmit={e=>{e.preventDefault();void save({action:'goals',solveTarget:solves,topicTarget:topics,timeZone:data.timeZone},'Weekly goals saved.');}}>
      <div style={grid}><Field label="Weekly problem target"><input style={input} required type="number" min={1} max={100} value={solves} onChange={e=>setSolves(Number(e.target.value))}/></Field><Field label="Weekly topic target"><input style={input} required type="number" min={1} max={36} value={topics} onChange={e=>setTopics(Number(e.target.value))}/></Field></div><Action type="submit" disabled={busy}>Save weekly goals</Action>
    </form></section>;
}
function Notebook({data,select,save,busy}:{data:PracticeData;select:(slug:string)=>void;save:Save;busy:boolean}) {
  const [query,setQuery]=useState(''),[matches,setMatches]=useState<PracticeProblem[]>([]),[searchError,setSearchError]=useState('');
  useEffect(()=>{
    const controller=new AbortController();setSearchError('');setMatches([]);
    if(query.trim().length<2)return;
    const timer=setTimeout(()=>{fetch('/api/practice?search='+encodeURIComponent(query),{signal:controller.signal,cache:'no-store'}).then(async r=>{const result=await r.json();if(!r.ok)throw Error(result.error);setMatches(result.problems);}).catch(e=>{if(!controller.signal.aborted)setSearchError(e.message);});},250);
    return()=>{clearTimeout(timer);controller.abort();};
  },[query]);
  return <><div style={panel}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Choose a problem</h2><Field label="Search problems for notes"><input style={input} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Enter at least two characters"/></Field>{searchError&&<p role="alert">{searchError}</p>}<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{matches.map(p=><Action key={p.slug} disabled={busy} onClick={()=>select(p.slug)}>{p.title}</Action>)}</div><p>Search returns up to 20 matches.</p></div>
    {data.selectedProblem&&<NoteEditor key={data.selectedProblem.slug+':'+(data.selectedNote?.updated_at??'new')} problem={data.selectedProblem} note={data.selectedNote} save={save} busy={busy}/>}
    <h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Recently edited notes</h2><p>Your latest 30 notes. Search for any problem to reopen older notes.</p>{!data.notes.length&&<p>Your notebook is empty. Choose a problem and capture what you learned.</p>}
    <div style={grid}>{data.notes.map(note=><article style={panel} key={note.problem_slug}><h3 style={{fontSize:17,fontWeight:800,marginBottom:8}}>{note.problem.title}</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{note.takeaway||note.mistake||'No takeaway recorded yet.'}</p><p>Confidence {note.confidence}/5</p><Action disabled={busy} onClick={()=>select(note.problem_slug)}>Edit notes for {note.problem.title}</Action></article>)}</div>
  </>;
}
function NoteEditor({problem,note,save,busy}:{problem:PracticeProblem;note:ProblemNote|null;save:Save;busy:boolean}) {
  const [draft,setDraft]=useState({approach:note?.approach??'',mistake:note?.mistake??'',edge_case:note?.edge_case??'',takeaway:note?.takeaway??''}),[confidence,setConfidence]=useState(note?.confidence??3);
  return <form style={panel} onSubmit={e=>{e.preventDefault();void save({action:'note',slug:problem.slug,...draft,confidence},'Problem notes saved.');}}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Notes: {problem.title}</h2><a href={'https://leetcode.com/problems/'+problem.slug+'/'} target="_blank" rel="noopener noreferrer" style={link}>Open problem ↗</a><div style={{...grid,marginTop:16}}>{([['approach','My approach'],['mistake','Failed assumption or mistake'],['edge_case','Tricky edge case'],['takeaway','Key takeaway']] as const).map(([field,label])=><Field key={field} label={label}><textarea rows={4} maxLength={4000} style={{...input,resize:'vertical'}} value={draft[field]} onChange={e=>setDraft({...draft,[field]:e.target.value})}/></Field>)}</div><Confidence value={confidence} onChange={setConfidence}/><Action type="submit" disabled={busy}>Save problem notes</Action></form>;
}
function ReviewCard({review,save,busy}:{review:PracticeData['reviews'][number];save:Save;busy:boolean}) {
  const [confidence,setConfidence]=useState(review.confidence),due=Date.parse(review.due_at)<=Date.now();
  return <article style={panel}><h3 style={{fontSize:17,fontWeight:800,marginBottom:8}}>{review.problem.title}</h3><p>{due?'Due now':'Upcoming'} · {new Date(review.due_at).toLocaleString()} · stage {review.stage+1}/4</p><p>Re-solve without notes, explain the approach, then rate your recall.</p><ProblemLinks problem={review.problem}/>{due&&<><Confidence value={confidence} onChange={setConfidence}/><Action disabled={busy} onClick={()=>void save({action:'review',slug:review.problem_slug,confidence},'Recall saved and your next review scheduled.')}>Complete recall: {review.problem.title}</Action></>}</article>;
}
function CodingInterview({data,save,busy}:{data:PracticeData;save:Save;busy:boolean}) {
  const [topic,setTopic]=useState('all'),[difficulty,setDifficulty]=useState('Easy'),[minutes,setMinutes]=useState(30);
  return <><p>Practice an unlocked coding problem with a saved timer. Your session survives reloads. Results are self-assessments and do not mark a problem solved or verified.</p>
    {data.activeAttempt?<ActiveInterview key={data.activeAttempt.id} attempt={data.activeAttempt} save={save} busy={busy}/>:<form style={panel} onSubmit={e=>{e.preventDefault();void save({action:'startInterview',topic,difficulty,minutes},'Interview started.');}}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Set up your session</h2><div style={grid}><Field label="Coding interview topic"><select style={input} value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">Any learned topic</option>{data.topics.map(t=><option key={t}>{t}</option>)}</select></Field><Field label="Coding interview difficulty"><select style={input} value={difficulty} onChange={e=>setDifficulty(e.target.value)}>{['Easy','Medium','Hard'].map(d=><option key={d}>{d}</option>)}</select></Field><Field label="Time limit in minutes"><input style={input} required type="number" min={5} max={120} value={minutes} onChange={e=>setMinutes(Number(e.target.value))}/></Field></div><Action type="submit" disabled={busy}>Start coding interview</Action><p><Link style={link} href="/my-topics">Edit learned topics</Link> to unlock more choices.</p></form>}
    <h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>Recent coding interviews</h2>{!data.attempts.length&&<p>No completed sessions yet.</p>}{data.attempts.map(a=><article style={panel} key={a.id}><h3 style={{fontSize:17,fontWeight:800,marginBottom:8}}>{a.problem.title}</h3><p>{a.outcome} · {a.hints_used} hints · confidence {a.confidence}/5 · {Math.max(0,Math.round((Date.parse(a.finished_at!)-Date.parse(a.started_at))/60000))} minutes elapsed / {a.duration_minutes} planned</p><p>{new Date(a.started_at).toLocaleString()}</p><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{a.reflection}</p><ProblemLinks problem={a.problem}/></article>)}</>;
}
function ActiveInterview({attempt,save,busy}:{attempt:CodingAttempt;save:Save;busy:boolean}) {
  const [now,setNow]=useState(Date.now()),[hints,setHints]=useState(0),[confidence,setConfidence]=useState(3),[outcome,setOutcome]=useState('partial'),[reflection,setReflection]=useState('');
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
  const seconds=Math.max(0,Math.ceil((Date.parse(attempt.started_at)+attempt.duration_minutes*60000-now)/1000));
  function finish(e:FormEvent){e.preventDefault();void save({action:'finishInterview',id:attempt.id,hintsUsed:hints,confidence,outcome,reflection},'Interview result saved.');}
  return <form style={panel} onSubmit={finish}><h2 style={{fontSize:20,fontWeight:800,marginBottom:12}}>{attempt.problem.title}</h2><p>{attempt.problem.curriculumTopic} · {attempt.problem.difficulty}</p><p role="timer" aria-label="Interview time remaining" style={{fontSize:28,fontWeight:800}}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</p>{seconds===0&&<p role="status">Time is up. Record your result below; overtime remains part of your session history.</p>}<a style={link} href={'https://leetcode.com/problems/'+attempt.problem.slug+'/'} target="_blank" rel="noopener noreferrer">Open interview problem ↗</a><p>Try independently before consulting hints or solutions.</p><div style={grid}><Field label="Hints used"><input style={input} type="number" required min={0} max={20} value={hints} onChange={e=>setHints(Number(e.target.value))}/></Field><Field label="Interview outcome"><select style={input} value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="solved">Solved</option><option value="partial">Partial solution</option><option value="stuck">Stuck / end session</option></select></Field></div><Confidence value={confidence} onChange={setConfidence}/><Field label="Interview reflection"><textarea style={input} rows={4} maxLength={4000} value={reflection} onChange={e=>setReflection(e.target.value)}/></Field><Action type="submit" disabled={busy}>Finish and save interview</Action></form>;
}
