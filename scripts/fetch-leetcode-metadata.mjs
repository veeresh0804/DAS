import { writeFileSync } from 'node:fs';

const query = `query($skip: Int!) { problemsetQuestionList: questionList(categorySlug: "", limit: 100, skip: $skip, filters: {}) {
  total: totalNum questions: data { acRate difficulty questionFrontendId paidOnly: isPaidOnly title titleSlug topicTags { slug } }
} }`;
async function page(skip) {
  const response = await fetch('https://leetcode.com/graphql/', {method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({query,variables:{skip}}),signal:AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error('LeetCode metadata request failed: HTTP ' + response.status);
  const result = await response.json();
  if (result.errors) throw new Error('LeetCode metadata query failed');
  return result.data.problemsetQuestionList;
}
const first = await page(0);
const questions = [...first.questions];
for (let offset = 100; offset < first.total; offset += 300) {
  const offsets = [offset,offset+100,offset+200].filter(skip=>skip<first.total);
  const pages = await Promise.all(offsets.map(page));
  for (const result of pages) {
    if (result.total !== first.total) throw new Error('Catalog changed during download. Try again later.');
    questions.push(...result.questions);
  }
  console.log('Fetched ' + questions.length + ' / ' + first.total + ' public metadata records');
}
if (questions.length !== first.total || new Set(questions.map(p=>p.titleSlug)).size !== first.total) throw new Error('Incomplete or duplicate catalog');
const problems = questions.filter(p=>/^\d+$/.test(p.questionFrontendId)).map(p=>({
  id:Number(p.questionFrontendId),title:p.title,slug:p.titleSlug,difficulty:p.difficulty,paidOnly:p.paidOnly,
  acceptanceRate:Math.round(p.acRate*100)/100, topics:p.topicTags.map(tag=>tag.slug),companies:[],
  url:'https://leetcode.com/problems/'+p.titleSlug+'/',
}));
writeFileSync(new URL('./leetcode-public-metadata.json',import.meta.url),JSON.stringify(problems));
console.log('Saved ' + problems.length + ' numbered problems. Source: https://leetcode.com/problemset/');
