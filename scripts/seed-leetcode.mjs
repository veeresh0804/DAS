// Run: node scripts/seed-leetcode.mjs
// Seeds all 3977 LeetCode problems into Supabase.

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

async function seed() {
  console.log('Reading leetcode-modify.json...');
  const rawPath = 'C:\\Users\\manoh\\OneDrive\\Desktop\\leetscrapper\\leetcode-scraper\\data\\New folder\\leetcode-modify.json';
  const raw = JSON.parse(readFileSync(rawPath, 'utf-8'));
  console.log(`Loaded ${raw.length} problems`);

  // Clear existing data
  console.log('Clearing old leetcode_problems data...');
  await supabase.from('leetcode_problems').delete().neq('id', 0); // delete all

  // Insert in chunks
  const chunkSize = 200;
  let inserted = 0;

  for (let i = 0; i < raw.length; i += chunkSize) {
    const chunk = raw.slice(i, i + chunkSize).map((p) => ({
      leetcode_id: p.id,
      title: p.title,
      slug: p.slug,
      difficulty: p.difficulty,
      topics: p.topics || [],
      companies: p.companies || [],
      acceptance_rate: p.acceptanceRate ?? null,
      paid_only: p.paidOnly ?? false,
      url: p.url,
      tags: [],   // JSONB array (will be stored as [] in JSONB column after migration)
    }));

    const { error } = await supabase.from('leetcode_problems').insert(chunk, { onConflict: 'leetcode_id' });
    if (error) {
      console.error(`Error at chunk ${i}:`, error.message);
      process.exit(1);
    }

    inserted += chunk.length;
    console.log(`  Inserted ${inserted}/${raw.length} problems`);
  }

  console.log(`\nSeed complete! ${inserted} problems inserted.`);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
