import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyQueue,nextReview,dayInZone,weekStart} from '../src/lib/practice/learning.ts';

const problem=(slug,extra={})=>({slug,title:slug,difficulty:'Easy',importance:'Core',curriculumTopic:'Arrays',prerequisites:['Java Basics'],...extra});
test('recall spacing resets weak recall, progresses normal recall and accelerates confident recall',()=>{
  assert.deepEqual(nextReview(2,1),{stage:0,days:1});
  assert.deepEqual(nextReview(0,3),{stage:1,days:3});
  assert.deepEqual(nextReview(1,4),{stage:2,days:7});
  assert.deepEqual(nextReview(0,5),{stage:2,days:7});
  assert.deepEqual(nextReview(3,5),{stage:3,days:14});
});
test('weekly goals use the learner time zone and Monday boundary across year transitions',()=>{
  assert.equal(dayInZone(new Date('2026-11-22T20:00:00Z'),'Asia/Kolkata'),'2026-11-23');
  assert.equal(weekStart('2026-11-23'),'2026-11-23');
  assert.equal(weekStart('2027-01-03'),'2026-12-28');
});
test('daily queue excludes locked, paid and solved fresh problems; due recall comes first',()=>{
  const problems=[problem('locked',{prerequisites:['Trees']}),problem('paid',{paidOnly:true}),problem('old'),problem('fresh')];
  const queue=dailyQueue(problems,new Set(['Java Basics']),new Set(['old']),[{problem_slug:'old',due_at:'2026-11-20T00:00:00Z',stage:0,confidence:3}],'2026-11-23',Date.parse('2026-11-23T00:00:00Z'));
  assert.deepEqual(queue.map(p=>p.slug),['old','fresh']);assert.equal(queue[0].review,true);
});
test('daily queue is stable for the same day, caps at five and favors less-practiced topics',()=>{
  const problems=[problem('solved'),...Array.from({length:12},(_,i)=>problem('p'+i,{curriculumTopic:i%2?'Strings':'Arrays'}))];
  const args=[problems,new Set(['Java Basics']),new Set(['solved']),[],'2026-11-23'];
  const first=dailyQueue(...args);
  assert.equal(first.length,5);assert.deepEqual(first,dailyQueue(...args));
  assert.ok(first.every(p=>p.curriculumTopic==='Strings'));
});
test('future or unsolved review records cannot enter the recall queue',()=>{
  const queue=dailyQueue([problem('old')],new Set(['Java Basics']),new Set(['old']),[{problem_slug:'old',due_at:'2027-01-01T00:00:00Z',stage:0,confidence:3}],'2026-11-23',Date.parse('2026-11-23'));
  assert.deepEqual(queue,[]);
});
