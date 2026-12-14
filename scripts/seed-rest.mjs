// Run: node scripts/seed-rest.mjs
// Seeds topics + 447 problems into Supabase via REST API.
// Tables must already exist (run setup.sql in SQL editor first).

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env.local manually
try {
  const envPath = join(__dirname, '..', '.env.local');
  const envContent = readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
} catch {}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  'apikey': serviceRoleKey,
  'Authorization': `Bearer ${serviceRoleKey}`,
};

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

async function upsert(table, rows) {
  if (rows.length === 0) return;
  const res = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to upsert ${table}: ${res.status} ${text.slice(0, 200)}`);
  }
  console.log(`  Upserted ${rows.length} rows into ${table}`);
}

async function main() {
  // 1. Seed topics
  const topics = Object.entries(TOPIC_SLUG_MAP).map(([name, slug]) => ({
    id: slug,
    name,
    slug,
  }));
  await upsert('topics', topics);
  console.log(`Seeded ${topics.length} topics`);

  // 2. Seed sheet_problems
  const rawPath = join(__dirname, '..', 'src', 'lib', 'curriculum', 'problemSheet.json');
  const raw = JSON.parse(readFileSync(rawPath, 'utf-8'));
  console.log(`Loaded ${raw.length} problems from sheet`);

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
    await upsert('sheet_problems', chunk);
  }
  console.log(`Seeded ${raw.length} sheet problems`);
  console.log('Seed complete!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
