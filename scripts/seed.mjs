// Run: node scripts/seed.mjs
// Seeds the 447 DSA problems and 15 topics into Supabase.

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TOPIC_SLUG_MAP = {
  'Array': 'array',
  'Matrix': 'matrix',
  'String': 'string',
  'Searching & Sorting': 'searching-sorting',
  'LinkedList': 'linked-list',
  'Binary Trees': 'binary-trees',
  'Binary Search Trees': 'bst',
  'Greedy': 'greedy',
  'BackTracking': 'backtracking',
  'Stacks & Queues': 'stacks-queues',
  'Heap': 'heap',
  'Graph': 'graph',
  'Trie': 'trie',
  'Dynamic Programming': 'dynamic-programming',
  'Bit Manipulation': 'bit-manipulation',
};

async function seed() {
  // 1. Seed topics
  const topics = Object.entries(TOPIC_SLUG_MAP).map(([name, slug]) => ({
    id: slug,
    name,
    slug,
  }));

  const { error: topicError } = await supabase.from('topics').upsert(topics, { onConflict: 'id' });
  if (topicError) throw new Error(`Topic seed failed: ${topicError.message}`);
  console.log(`Seeded ${topics.length} topics`);

  // 2. Seed sheet_problems
  const rawPath = join(__dirname, '..', 'src', 'lib', 'curriculum', 'problemSheet.json');
  const raw = JSON.parse(readFileSync(rawPath, 'utf-8'));

  const chunkSize = 100;
  for (let i = 0; i < raw.length; i += chunkSize) {
    const chunk = raw.slice(i, i + chunkSize).map((p, idx) => {
      const topic = p['Topic:'];
      const slug = TOPIC_SLUG_MAP[topic] || topic.toLowerCase().replace(/\s+/g, '-');
      return {
        id: `ps-${slug}-${String(i + idx + 1).padStart(3, '0')}`,
        title: p['Problem: '],
        topic,
        topic_slug: slug,
        url: p['URL'] || '',
        problem_index: i + idx,
      };
    });

    const { error } = await supabase.from('sheet_problems').upsert(chunk, { onConflict: 'id' });
    if (error) throw new Error(`Sheet seed failed at chunk ${i}: ${error.message}`);
    console.log(`  Inserted ${chunk.length} problems (${i + 1}-${i + chunk.length})`);
  }

  console.log(`Seeded ${raw.length} sheet problems`);
  console.log('Seed complete!');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
