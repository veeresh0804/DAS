import { encodeCatalog } from '../src/lib/curriculum/codec.ts';
import { enrichProblems, summarize, TOPICS } from './curriculum-tools.mjs';
// ============================================================
// sort-problems.mjs — Problem Sorter
//
// Maps LeetCode problems to a 37-topic curriculum using the
// HIGHEST topicPosition rule (most advanced tag wins).
//
// Run: node scripts/sort-problems.mjs
// ============================================================

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ----- Configuration --------------------------------------------------------

const INPUT_PATH = process.argv[2] || process.env.LEETCODE_DATA_PATH;
const OUTPUT_DIR = join(__dirname, '..', 'src', 'lib', 'curriculum');
const OUTPUT_PATH = join(OUTPUT_DIR, 'problems-sorted.json');
const SUMMARY_PATH = join(OUTPUT_DIR, 'problems-summary.json');

// ----- Topic Sequence -------------------------------------------------------

const TOPIC_SEQUENCE = [
  'Java Basics',              //  1
  'Operators',                //  2
  'Control Flow',             //  3
  'Methods',                  //  4
  'Recursion',                //  5
  'Arrays',                   //  6
  'Strings',                  //  7
  'Matrix',                   //  8
  'Hashing',                  //  9
  'Linked List',              // 10
  'Stacks',                   // 11
  'Queues',                   // 12
  'Sorting Algorithms',       // 13
  'Binary Search',            // 14
  'Two Pointers',             // 15
  'Sliding Window',           // 16
  'Bit Manipulation',         // 17
  'Binary Trees',             // 18
  'Binary Search Trees',      // 19
  'Heaps',                    // 20
  'Tries',                    // 21
  'Graphs',                   // 22
  'Disjoint Set Union',       // 23
  'Segment Tree',             // 24
  'Backtracking',             // 25
  'Greedy',                   // 26
  'Divide and Conquer',       // 27
  '1D Dynamic Programming',   // 28
  '2D Dynamic Programming',   // 29
  'Advanced Graphs',          // 30
  'Math and Number Theory',   // 31
  'String Matching',          // 32
  'Advanced Trie',            // 33
  'Game Theory',              // 34
  'OOP and Design',           // 35
  'Competitive Programming',  // 36
  'Uncategorized',            // 37
];

const TOPIC_POSITION = {};
for (let i = 0; i < TOPIC_SEQUENCE.length; i++) {
  TOPIC_POSITION[TOPIC_SEQUENCE[i]] = i + 1;
}

// ----- LeetCode Tag → Curriculum Topic Mapping --------------------------------

const TAG_TOPIC = {
  'array':                    'Arrays',
  'string':                   'Strings',
  'hash-table':               'Hashing',
  'linked-list':              'Linked List',
  'math':                     'Math and Number Theory',
  'dynamic-programming':      '1D Dynamic Programming',
  'greedy':                   'Greedy',
  'binary-search':            'Binary Search',
  'sorting':                  'Sorting Algorithms',
  'two-pointers':             'Two Pointers',
  'sliding-window':           'Sliding Window',
  'stack':                    'Stacks',
  'queue':                    'Queues',
  'tree':                     'Binary Trees',
  'binary-tree':              'Binary Trees',
  'binary-search-tree':       'Binary Search Trees',
  'heap-priority-queue':      'Heaps',
  'trie':                     'Tries',
  'graph':                    'Graphs',
  'depth-first-search':       'Graphs',
  'breadth-first-search':     'Graphs',
  'union-find':               'Disjoint Set Union',
  'segment-tree':             'Segment Tree',
  'binary-indexed-tree':      'Segment Tree',
  'backtracking':             'Backtracking',
  'divide-and-conquer':       'Divide and Conquer',
  'bit-manipulation':         'Bit Manipulation',
  'recursion':                'Recursion',
  'matrix':                   'Matrix',
  'simulation':               'Uncategorized',
  'design':                   'OOP and Design',
  'string-matching':          'String Matching',
  'topological-sort':         'Advanced Graphs',
  'shortest-path':            'Advanced Graphs',
  'game-theory':              'Game Theory',
  'number-theory':            'Math and Number Theory',
  'combinatorics':            'Math and Number Theory',
  'geometry':                 'Competitive Programming',
  'interactive':              'Competitive Programming',
};

// Tags that should be deprioritized when combined with a specific DSA tag
const DEPRIORITIZE_TAGS = new Set(['math', 'simulation']);

// ----- Importance Rules -----------------------------------------------------

function assignImportance(difficulty, acceptanceRate, paidOnly) {
  if (paidOnly) return 'Optional';
  const rate = acceptanceRate ?? 50;

  if (difficulty === 'Easy') {
    if (rate > 50) return 'Core';
    return 'Practice';
  }
  if (difficulty === 'Medium') {
    if (rate > 45) return 'Core';
    if (rate >= 25) return 'Practice';
    return 'Optional';
  }
  // Hard
  if (rate > 40) return 'Practice';
  return 'Optional';
}

// ----- Topic Resolution -----------------------------------------------------
//
// Given a set of LeetCode tags, find the best curriculum topic by picking
// the tag that maps to the HIGHEST topicPosition (most advanced).
//
// Exception: if the only tags are "math" or "simulation" combined with
// a more specific DSA tag, prefer the DSA tag.

function resolveTopic(leetcodeTags) {
  if (!leetcodeTags || leetcodeTags.length === 0) {
    return { curriculumTopic: 'Uncategorized', topicPosition: 37 };
  }

  let bestTopic = null;
  let bestPos = 0;

  for (const tag of leetcodeTags) {
    const topic = TAG_TOPIC[tag];
    if (!topic) continue;
    const pos = TOPIC_POSITION[topic];

    if (pos > bestPos) {
      bestPos = pos;
      bestTopic = topic;
    }
  }

  // If no known tag matched, fall back to Uncategorized
  if (bestTopic === null) {
    return { curriculumTopic: 'Uncategorized', topicPosition: 37 };
  }

  // Exception: if best topic is Math/Uncategorized (from math/simulation)
  // and there's a more specific DSA tag available, prefer the DSA tag
  if (DEPRIORITIZE_TAGS.has(leetcodeTags.find(t => TAG_TOPIC[t] === bestTopic))) {
    let fallbackTopic = null;
    let fallbackPos = 0;
    for (const tag of leetcodeTags) {
      const topic = TAG_TOPIC[tag];
      if (!topic) continue;
      if (DEPRIORITIZE_TAGS.has(tag)) continue;
      const pos = TOPIC_POSITION[topic];
      if (pos > fallbackPos) {
        fallbackPos = pos;
        fallbackTopic = topic;
      }
    }
    if (fallbackTopic) {
      return { curriculumTopic: fallbackTopic, topicPosition: TOPIC_POSITION[fallbackTopic] };
    }
  }

  return { curriculumTopic: bestTopic, topicPosition: TOPIC_POSITION[bestTopic] };
}

// ----- Main ----------------------------------------------------------------

function main() {
  console.log('=== DSA Problem Sorter ===\n');

  // Step 1 — Read input
  if (!INPUT_PATH || !existsSync(INPUT_PATH)) {
    console.error(`ERROR: Input file not found at:\n  ${INPUT_PATH}\n`);
    process.exit(1);
  }

  console.log(`Reading input: ${INPUT_PATH}`);
  const raw = JSON.parse(readFileSync(INPUT_PATH, 'utf-8'));
  console.log(`Total problems loaded: ${raw.length}\n`);

  // Step 2 — Map and enrich
  console.log('Processing problems...');
  const results = [];

  for (const p of raw) {
    const { curriculumTopic, topicPosition } = resolveTopic(p.topics ?? []);

    const difficulty = p.difficulty ?? 'Easy';
    const diffOffset = difficulty === 'Easy' ? 0 : difficulty === 'Medium' ? 500 : 800;
    const sortOrder = topicPosition * 1000 + diffOffset;

    const importance = assignImportance(difficulty, p.acceptanceRate, p.paidOnly);

    results.push({
      ...p,
      curriculumTopic,
      topicPosition,
      sortOrder,
      importance,
    });
  }

  // Step 3 — Sort by sortOrder ascending
  results.sort((a, b) => a.sortOrder - b.sortOrder);
  console.log(`Processed and sorted ${results.length} problems\n`);

  // Step 4 — Validate
  console.log('=== Validation ===\n');

  // Build topic breakdown
  const problemsByTopic = {};
  for (const r of results) {
    const t = r.curriculumTopic;
    if (!problemsByTopic[t]) problemsByTopic[t] = { total: 0, core: 0, practice: 0, optional: 0 };
    problemsByTopic[t].total++;
    if (r.importance === 'Core') problemsByTopic[t].core++;
    else if (r.importance === 'Practice') problemsByTopic[t].practice++;
    else if (r.importance === 'Optional') problemsByTopic[t].optional++;
  }

  console.log(`Total problems processed: ${results.length}`);
  const inputCount = raw.length;
  if (results.length !== inputCount) {
    console.log(`  WARNING: Output count (${results.length}) differs from input count (${inputCount})`);
  }

  // Uncategorized
  const uncategorized = results.filter((r) => r.curriculumTopic === 'Uncategorized');
  console.log(`\nUncategorized problems: ${uncategorized.length}`);
  if (uncategorized.length > 0) {
    console.log(`  First ${Math.min(10, uncategorized.length)} titles:`);
    for (const u of uncategorized.slice(0, 10)) {
      console.log(`    [${u.id}] ${u.title} (${u.difficulty}, rate: ${u.acceptanceRate}%) — tags: [${(u.topics ?? []).join(', ')}]`);
    }
  }

  // Missing fields
  const missingFields = results.filter(
    (r) => r.curriculumTopic == null || r.topicPosition == null || r.sortOrder == null || r.importance == null
  );
  if (missingFields.length > 0) {
    console.log(`\nNEEDS REVIEW — Problems with missing fields: ${missingFields.length}`);
    for (const m of missingFields.slice(0, 20)) {
      console.log(`  [${m.id}] ${m.title}`);
    }
  } else {
    console.log('\nAll problems have required fields.');
  }

  // Breakdown by topic (in curriculum order)
  console.log('\nBreakdown by curriculum topic:');
  for (const t of TOPIC_SEQUENCE) {
    const b = problemsByTopic[t];
    if (b) {
      const pos = TOPIC_POSITION[t];
      const label = `${t} (pos ${pos})`.padEnd(35);
      console.log(`  ${label} ${b.total} problems  (Core: ${b.core}, Practice: ${b.practice}, Optional: ${b.optional})`);
    }
  }
  // Also show any topics not in the sequence (shouldn't happen)
  for (const t of Object.keys(problemsByTopic)) {
    if (!TOPIC_POSITION[t]) {
      console.log(`  ${t} (OUTSIDE SEQUENCE) ${problemsByTopic[t].total} problems`);
    }
  }

  // Importance breakdown
  const impBreakdown = { Core: 0, Practice: 0, Optional: 0 };
  for (const r of results) {
    if (impBreakdown[r.importance] !== undefined) impBreakdown[r.importance]++;
  }
  console.log('\nBreakdown by importance:');
  console.log(`  Core:      ${impBreakdown.Core}`);
  console.log(`  Practice:  ${impBreakdown.Practice}`);
  console.log(`  Optional:  ${impBreakdown.Optional}`);

  // Difficulty breakdown
  const diffBreakdown = { Easy: 0, Medium: 0, Hard: 0 };
  for (const r of results) {
    const d = r.difficulty;
    if (diffBreakdown[d] !== undefined) diffBreakdown[d]++;
  }
  console.log('\nBreakdown by difficulty:');
  console.log(`  Easy:   ${diffBreakdown.Easy}`);
  console.log(`  Medium: ${diffBreakdown.Medium}`);
  console.log(`  Hard:   ${diffBreakdown.Hard}`);

  // paidOnly
  const paidCount = results.filter((r) => r.paidOnly).length;
  console.log(`\npaidOnly (locked) problems: ${paidCount}`);

  // Ambiguous — multiple tags mapping to the same highest topicPosition
  console.log('\nProblems with multiple tags at the same highest topicPosition:');
  let ambiguousCount = 0;
  for (const r of results) {
    const tags = r.topics ?? [];
    if (tags.length < 2) continue;

    // Find all tags that map to the highest topicPosition
    const mappedTags = tags
      .map((t) => ({ tag: t, topic: TAG_TOPIC[t], pos: TAG_TOPIC[t] ? TOPIC_POSITION[TAG_TOPIC[t]] : 0 }))
      .filter((e) => e.pos > 0);

    if (mappedTags.length < 2) continue;

    const maxPos = Math.max(...mappedTags.map((e) => e.pos));
    const atMaxPos = mappedTags.filter((e) => e.pos === maxPos);
    const uniqueTopics = [...new Set(atMaxPos.map((e) => e.topic))];

    if (uniqueTopics.length >= 2) {
      ambiguousCount++;
      if (ambiguousCount <= 15) {
        console.log(`  [${r.id}] ${r.title} — tied: ${atMaxPos.map((e) => `${e.topic}(pos${e.pos})`).join(', ')} (tags: [${tags.join(', ')}])`);
      }
    }
  }
  if (ambiguousCount === 0) {
    console.log('  (none)');
  } else {
    console.log(`  Total ambiguous: ${ambiguousCount} problems`);
  }

  // ----- Step 5 — Write Output -----
  console.log('\n=== Writing Output ===\n');
  const output = JSON.stringify(encodeCatalog(enrichProblems(results), TOPICS));
  if (Buffer.byteLength(output) > 1_000_000) throw new Error('Curriculum exceeds 1MB budget');
  writeFileSync(OUTPUT_PATH, output, 'utf-8');
  console.log(`Written: ${OUTPUT_PATH} (${results.length} problems)`);

  // Build summary
  const sortedTopics = Object.keys(problemsByTopic).sort(
    (a, b) => (TOPIC_POSITION[a] ?? 99) - (TOPIC_POSITION[b] ?? 99)
  );
  const summaryBreakdown = {};
  for (const t of sortedTopics) {
    const b = problemsByTopic[t];
    summaryBreakdown[t] = { total: b.total, core: b.core, practice: b.practice, optional: b.optional };
  }

  const summary = {
    totalProblems: results.length,
    generatedAt: new Date().toISOString(),
    topicBreakdown: summaryBreakdown,
    difficultyBreakdown: diffBreakdown,
    importanceBreakdown: impBreakdown,
    paidOnlyCount: paidCount,
    uncategorizedCount: uncategorized.length,
  };

  writeFileSync(SUMMARY_PATH, JSON.stringify(summarize(enrichProblems(results)), null, 2), 'utf-8');
  console.log(`Written: ${SUMMARY_PATH}`);

  console.log('\n=== Done ===');
}

main();
