// ============================================================
// seed-dsa450.mjs — Seed DSA 450 Problems
//
// Reads 450DSA.json and inserts into preparation_questions
// with category = 'dsa450'.
//
// Run: node scripts/seed-dsa450.mjs
// ============================================================

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ----- Load .env.local ------------------------------------------------------

const envPath = join(__dirname, '..', '.env.local');
try {
  const envContent = readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) process.env[match[1].trim()] = match[2].trim();
  }
} catch {
  console.warn('No .env.local found, relying on environment variables.');
}

// ----- Configuration --------------------------------------------------------

const DSA450_PATH = 'C:\\Users\\manoh\\Downloads\\450DSA.json';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ----- Main ----------------------------------------------------------------

function main() {
  console.log('=== DSA 450 Seeder ===\n');

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('ERROR: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Read JSON
  console.log(`Reading: ${DSA450_PATH}`);
  const raw = JSON.parse(readFileSync(DSA450_PATH, 'utf-8').replace(/^\uFEFF/, ''));
  const problems = raw.Sheet1 ?? [];
  console.log(`Total problems: ${problems.length}\n`);

  // Map to preparation_questions format
  const questions = problems.map((p, idx) => {
    const topic = (p['Topic:'] ?? '').trim();
    const title = (p['Problem: '] ?? '').trim();
    const url = (p['URL'] ?? '').trim();

    return {
      source_id: idx + 1,
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      difficulty: 'Medium', // DSA 450 has no difficulty info
      url: url === '<->' ? null : url,
      acceptance_rate: null,
      paid_only: false,
      topics: [topic],
      companies: [],
      category: 'dsa450',
      importance: 'Core',
    };
  });

  // Log topic breakdown
  const topicCounts = {};
  for (const q of questions) {
    const t = q.topics[0];
    topicCounts[t] = (topicCounts[t] ?? 0) + 1;
  }
  console.log('Topic breakdown:');
  Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).forEach(([t, c]) => {
    console.log(`  ${t}: ${c}`);
  });

  // Insert in batches
  async function seed() {
    console.log('\nSeeding into Supabase...');

    const BATCH_SIZE = 100;
    let inserted = 0;

    for (let i = 0; i < questions.length; i += BATCH_SIZE) {
      const batch = questions.slice(i, i + BATCH_SIZE);
      const { error } = await supabase
        .from('preparation_questions')
        .insert(batch);

      if (error) {
        console.error(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} failed:`, error.message);
      } else {
        inserted += batch.length;
        console.log(`  Inserted ${inserted}/${questions.length}`);
      }
    }

    console.log(`\n=== Done ===`);
    console.log(`Total inserted: ${inserted}/${questions.length}`);
  }

  seed().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

main();
