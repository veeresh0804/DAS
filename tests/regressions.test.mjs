import { encodeCatalog, decodeCatalog } from '../src/lib/curriculum/codec.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enrichProblems, summarize, TOPICS } from '../scripts/curriculum-tools.mjs';
import { recommendProblems, isProblemUnlocked } from '../src/lib/curriculum/learning.ts';
import { positiveInteger, safeRedirectPath, isSubmissionUrl } from '../src/lib/utils/validation.ts';
import { fetchAllRows } from '../src/lib/db/paginate.ts';

const packed = JSON.parse(readFileSync(new URL('../src/lib/curriculum/problems-sorted.json', import.meta.url)));
const problems = decodeCatalog(packed);
const summary = JSON.parse(readFileSync(new URL('../src/lib/curriculum/problems-summary.json', import.meta.url)));

test('checked-in curriculum and summary agree at topic and difficulty level', () => {
  const actual = summarize(problems);
  for (const key of ['totalProblems', 'topicBreakdown', 'difficultyBreakdown', 'importanceBreakdown', 'paidOnlyCount', 'uncategorizedCount']) {
    assert.deepEqual(summary[key], actual[key]);
  }
  assert.ok(Buffer.byteLength(JSON.stringify(packed)) < 1_000_000);
  assert.equal(new Set(problems.map(p => p.id)).size, problems.length);
  assert.equal(new Set(problems.map(p => p.slug)).size, problems.length);
});

test('generated topic identifiers match every topic displayed by the application', () => {
  const source = readFileSync(new URL('../src/lib/types.ts', import.meta.url), 'utf8');
  const topicBlock = source.split('export const CURRICULUM_TOPICS = [')[1].split('] as const')[0];
  const topics = [...topicBlock.matchAll(/'([^']+)'/g)].map(match => match[1]);
  assert.deepEqual(TOPICS, topics);
  for (const p of problems) {
    assert.ok(topics.includes(p.curriculumTopic));
    for (const topic of p.prerequisites) assert.ok(topics.includes(topic));
  }
});

test('prerequisite regeneration is idempotent and keeps arrays gated behind Java basics', () => {
  assert.deepEqual(enrichProblems(problems), problems);
  const array = enrichProblems([{id:10000, slug:'array-check', title:'Array check', curriculumTopic:'Arrays', difficulty:'Easy', importance:'Core'}])[0];
  assert.equal(isProblemUnlocked(array, new Set()), false);
  assert.equal(isProblemUnlocked(array, new Set(['Java Basics'])), true);
});

test('import rejects unknown classifications and duplicate problems before writes', () => {
  assert.throws(() => enrichProblems([{...problems[0], curriculumTopic:'Fake Topic'}]), /Unknown topic/);
  assert.throws(() => enrichProblems([problems[0], problems[0]]), /duplicate/);
  assert.throws(() => enrichProblems([{...problems[0], difficulty:'Impossible'}]), /classification/);
});

test('recommendations consume slug-keyed progress and exclude only solved eligible Core problems', () => {
  const make = (id, overrides = {}) => ({...problems[0], id, slug:'p-' + id, topicPosition:6, difficulty:'Easy', importance:'Core', prerequisites:['Arrays'], ...overrides});
  const rows = [make(1), make(2), make(3, {importance:'Practice'}), make(4, {prerequisites:['Graphs']}), make(5, {difficulty:'Hard'})];
  const results = recommendProblems(rows, new Set(['Arrays']), {'p-1':{status:'solved'}, 'p-2':{status:'pending'}}, 5);
  assert.deepEqual(results.map(p=>p.slug), ['p-2','p-5']);
  assert.equal(rows.length, 5);
  assert.deepEqual(recommendProblems(rows, new Set(), {}, 5), []);
});

test('pagination reads beyond the API row limit with stable page boundaries', async () => {
  const records = Array.from({length:1203}, (_,id)=>({id}));
  const calls = [];
  const result = await fetchAllRows(async (from,to) => {calls.push([from,to]); return {data:records.slice(from,to+1),error:null};});
  assert.deepEqual(result, records);
  assert.deepEqual(calls, [[0,499],[500,999],[1000,1499]]);
});

test('pagination propagates backend failures instead of returning incomplete success', async () => {
  await assert.rejects(fetchAllRows(async () => ({data:null,error:{message:'unavailable'}})), /unavailable/);
});

test('malformed pagination is rejected and valid limits are bounded', () => {
  for (const value of ['abc','-1','0','1.2','1e6','Infinity','','9007199254740993']) assert.throws(() => positiveInteger(value,50,200));
  assert.equal(positiveInteger(null,50,200),50);
  assert.equal(positiveInteger('1000',50,200),200);
});

test('OAuth redirects remain local including backslash and control-character attacks', () => {
  for (const value of ['https://evil.example','//evil.example','/\\evil.example','/\nevil.example','javascript:alert(1)',null]) assert.equal(safeRedirectPath(value),'/dashboard');
  assert.equal(safeRedirectPath('/my-topics?next=1'),'/my-topics?next=1');
});

test('submission links accept only the intended HTTPS host and numeric submission path', () => {
  assert.ok(isSubmissionUrl('https://leetcode.com/submissions/detail/123/'));
  for (const url of ['http://leetcode.com/submissions/detail/123','https://leetcode.com.evil.example/submissions/detail/123','https://leetcode.com/submissions/detail/123?next=bad','javascript:alert(1)',null]) assert.equal(isSubmissionUrl(url),false);
});

test('compact catalog round-trips all prerequisites, topics and problem fields',()=>{assert.deepEqual(decodeCatalog(encodeCatalog(problems,TOPICS)),problems); assert.throws(()=>decodeCatalog({format:'unknown'}),/Invalid curriculum/);});
