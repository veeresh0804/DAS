const BASE_PREREQUISITES = {
  'Java Basics': [],
  'Operators': [],
  'Control Flow': [],
  'Methods': [],
  'Recursion': [],
  'Arrays': ['Java Basics'],
  'Strings': ['Java Basics', 'Arrays'],
  'Matrix': ['Arrays'],
  'Hashing': ['Arrays'],
  'Linked List': ['Java Basics', 'Recursion'],
  'Stacks': ['Arrays'],
  'Queues': ['Arrays'],
  'Sorting Algorithms': ['Arrays'],
  'Binary Search': ['Arrays', 'Sorting Algorithms'],
  'Two Pointers': ['Arrays'],
  'Sliding Window': ['Arrays', 'Hashing'],
  'Bit Manipulation': ['Java Basics'],
  'Binary Trees': ['Recursion'],
  'Binary Search Trees': ['Binary Trees'],
  'Heaps': ['Arrays', 'Binary Trees'],
  'Tries': ['Hashing'],
  'Graphs': ['Arrays', 'Recursion'],
  'Disjoint Set Union': ['Arrays', 'Graphs'],
  'Segment Tree': ['Arrays'],
  'Backtracking': ['Recursion', 'Arrays'],
  'Greedy': ['Arrays', 'Sorting Algorithms'],
  'Divide and Conquer': ['Recursion'],
  '1D Dynamic Programming': ['Recursion', 'Arrays'],
  '2D Dynamic Programming': ['1D Dynamic Programming'],
  'Advanced Graphs': ['Graphs', 'Heaps'],
  'Math and Number Theory': ['Java Basics'],
  'String Matching': ['Strings', 'Hashing'],
  'Advanced Trie': ['Tries'],
  'Game Theory': ['1D Dynamic Programming'],
  'OOP and Design': ['Java Basics'],
  'Competitive Programming': ['Advanced Graphs', '2D Dynamic Programming'],
  'Uncategorized': []
};


export const TOPICS = Object.keys(BASE_PREREQUISITES);
export function enrichProblems(rows) {
  const ids = new Set(), slugs = new Set();
  const result = rows.map(p => {
    const curriculumTopic = p.curriculumTopic === 'Dynamic Programming' ? '1D Dynamic Programming' : p.curriculumTopic;
    if (!TOPICS.includes(curriculumTopic)) throw new Error('Unknown topic: ' + curriculumTopic);
    if (!Number.isInteger(p.id) || !p.title || !/^[a-z0-9-]+$/.test(p.slug) || ids.has(p.id) || slugs.has(p.slug)) throw new Error('Invalid or duplicate problem: ' + p.id);
    ids.add(p.id); slugs.add(p.slug);
    if (!['Easy', 'Medium', 'Hard'].includes(p.difficulty) || !['Core', 'Practice', 'Optional'].includes(p.importance)) throw new Error('Invalid problem classification: ' + p.id);
    const topicPosition = TOPICS.indexOf(curriculumTopic) + 1;
    const prerequisites = [...BASE_PREREQUISITES[curriculumTopic]];
    return {...p, curriculumTopic, topicPosition, sortOrder: topicPosition * 1000 + ({Easy:0,Medium:500,Hard:800}[p.difficulty]), prerequisites,
      paidOnly: p.paidOnly ?? false, acceptanceRate: p.acceptanceRate ?? 0, topics: p.topics ?? [], companies: p.companies ?? []};
  });
  return result.sort((a,b) => a.sortOrder - b.sortOrder || a.id - b.id);
}
export function summarize(problems) {
  const topicBreakdown = {}, difficultyBreakdown = {Easy:0,Medium:0,Hard:0}, importanceBreakdown = {Core:0,Practice:0,Optional:0};
  for (const p of problems) {
    const topic = topicBreakdown[p.curriculumTopic] ??= {total:0,core:0,practice:0,optional:0};
    topic.total++; topic[p.importance.toLowerCase()]++;
    difficultyBreakdown[p.difficulty]++; importanceBreakdown[p.importance]++;
  }
  return {totalProblems:problems.length, generatedAt:new Date().toISOString(), topicBreakdown, difficultyBreakdown, importanceBreakdown,
    paidOnlyCount:problems.filter(p=>p.paidOnly).length, uncategorizedCount:problems.filter(p=>p.curriculumTopic==='Uncategorized').length};
}
