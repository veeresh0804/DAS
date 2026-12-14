import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Pool, neonConfig } from '@neondatabase/serverless';
neonConfig.webSocketConstructor = WebSocket;
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url || new URL(url).hostname.includes('-pooler.')) throw new Error('Migrations require DATABASE_URL_UNPOOLED');
const pool = new Pool({connectionString:url});
const db = await pool.connect();
try {
  await db.query('create schema if not exists private');
  await db.query('create table if not exists private.app_migrations (version text primary key, checksum text not null, applied_at timestamptz not null default now())');
  const directory = new URL('../neon/migrations/',import.meta.url);
  for (const version of readdirSync(directory).filter(f=>f.endsWith('.sql')).sort()) {
    const source = readFileSync(new URL(version,directory),'utf8');
    const checksum = createHash('sha256').update(source).digest('hex');
    const existing = await db.query('select checksum from private.app_migrations where version=$1',[version]);
    if (existing.rows.length) { if(existing.rows[0].checksum!==checksum) throw new Error('Applied migration changed: '+version); continue; }
    await db.query('begin');
    try {
      await db.query(source);
      await db.query('insert into private.app_migrations(version,checksum) values($1,$2)',[version,checksum]);
      await db.query('commit');
      console.log('Applied '+version);
    } catch(error) {await db.query('rollback'); throw error;}
  }
} finally {db.release();await pool.end();}
