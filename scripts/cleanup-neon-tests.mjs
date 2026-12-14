import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { neon } from '@neondatabase/serverless';

const file = join(tmpdir(), 'das-neon-disposable-users.json');
const record = JSON.parse(readFileSync(file, 'utf8'));
if (!/^br-[a-z0-9-]+$/.test(record.branch)) throw new Error('Invalid fixture branch');
const project = 'cold-poetry-24696984';
const options = { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] };
const connection = execSync(`neon connection-string ${record.branch} --project-id ${project}`, options).trim();
if (!connection.startsWith('postgresql://')) throw new Error('Unexpected connection response');
const sql = neon(connection);
let removed = 0;
for (const id of [...new Set(record.ids)]) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Invalid fixture user ID');
  const users = await sql.query('select name,email from neon_auth."user" where id=$1', [id]);
  if (!users.length) continue;
  if (users[0].name !== 'DSA migration test' || !/^das-test-[a-z0-9-]+@example\.invalid$/.test(users[0].email)) {
    throw new Error('Refusing to remove a user that is not a recorded test fixture');
  }
  execSync(`neon neon-auth user delete ${id} --branch ${record.branch} --project-id ${project}`, options);
  removed++;
}
writeFileSync(file, JSON.stringify({ branch: record.branch, ids: [] }));
console.log(`Removed ${removed} verified disposable test accounts from ${record.branch}.`);
