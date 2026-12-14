// ============================================================
// seed-preparation.mjs — Seed Preparation Questions
//
// Reads problems-sorted.json, filters Uncategorized problems,
// and inserts them into the preparation_questions table.
//
// Run: node scripts/seed-preparation.mjs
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

const PROBLEMS_PATH = join(__dirname, '..', 'src', 'lib', 'curriculum', 'problems-sorted.json');
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ----- Main ----------------------------------------------------------------

function main() {
  console.log('=== Preparation Questions Seeder ===\n');

  // 1. Validate env
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    console.error('ERROR: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 2. Read problems
  console.log(`Reading: ${PROBLEMS_PATH}`);
  const allProblems = JSON.parse(readFileSync(PROBLEMS_PATH, 'utf-8'));
  console.log(`Total problems loaded: ${allProblems.length}\n`);

  // 3. Filter Uncategorized
  const uncategorized = allProblems.filter((p) => p.curriculumTopic === 'Uncategorized');
  console.log(`Uncategorized problems: ${uncategorized.length}\n`);

  // 4. Map to preparation questions
  const questions = uncategorized.map((p) => {
    const tags = p.topics ?? [];

    // Determine category from LeetCode tags
    let category = 'sql';
    if (tags.includes('database')) {
      category = 'database';
    } else if (tags.includes('shell')) {
      category = 'shell';
    } else if (tags.length === 0) {
      category = 'sql';
    }

    return {
      source_id: p.id,
      title: p.title,
      slug: p.slug,
      difficulty: p.difficulty,
      url: p.url ?? null,
      acceptance_rate: p.acceptanceRate ?? null,
      paid_only: p.paidOnly ?? false,
      topics: tags,
      companies: p.companies ?? [],
      category,
      importance: p.importance ?? 'Practice',
    };
  });

  // 5. Log breakdown
  const categoryCounts = {};
  for (const q of questions) {
    categoryCounts[q.category] = (categoryCounts[q.category] ?? 0) + 1;
  }
  console.log('Category breakdown:');
  for (const [cat, count] of Object.entries(categoryCounts)) {
    console.log(`  ${cat}: ${count}`);
  }

  const diffCounts = {};
  for (const q of questions) {
    diffCounts[q.difficulty] = (diffCounts[q.difficulty] ?? 0) + 1;
  }
  console.log('\nDifficulty breakdown:');
  for (const [diff, count] of Object.entries(diffCounts)) {
    console.log(`  ${diff}: ${count}`);
  }

  // 6. Insert in batches of 100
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
