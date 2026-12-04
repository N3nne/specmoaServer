import 'reflect-metadata';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from 'dotenv';
import { DataSource } from 'typeorm';
import { JobPostingEntity } from './entities/job-posting.entity';
import { importJobs } from './job-import';
import { PresentationJobSource } from './providers/presentation-job.source';
import { validatedPresentationPersonas } from './presentation-personas';

const root = resolve(__dirname, '../../..');
const bin = 'C:/Program Files/PostgreSQL/18/bin';
function pg(tool: string, url: URL, args: string[]) {
  const result = spawnSync(`${bin}/${tool}.exe`, args, { encoding: 'utf8', env: { ...process.env,
    PGHOST: url.hostname, PGPORT: url.port || '5432', PGDATABASE: url.pathname.slice(1),
    PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: url.hostname === 'localhost' ? 'disable' : 'require', PGCONNECT_TIMEOUT: '20',
  }, maxBuffer: 4 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`${tool} failed; inspect private backup configuration.`);
  return result.stdout;
}
const identifier = (value: string) => `"${value.replaceAll('"', '""')}"`;
async function baseline(db: { query: (query: string, args?: any[]) => Promise<any> }, tables: string[]) {
  const result: Record<string, { id: string; hash: string }[]> = {};
  for (const table of tables) {
    result[table] = await db.query(`SELECT id::text, md5(to_jsonb(t)::text) AS hash FROM public.${identifier(table)} t ORDER BY id`);
  }
  return result;
}

async function main() {
  if (!process.argv.includes('--apply')) throw new Error('Explicit --apply is required.');
  const cloudEnv = parse(await readFile(resolve(root, 'server/.env.prototype.local')));
  const localEnv = parse(await readFile(resolve(root, 'server/.env')));
  const cloudUrl = new URL(cloudEnv.DATABASE_URL);
  const localUrl = new URL(localEnv.DATABASE_URL);
  if (cloudUrl.hostname !== 'aws-1-ap-northeast-2.pooler.supabase.com' ||
    decodeURIComponent(cloudUrl.username) !== 'postgres.blhmmnwdmdfumzhvrrnz' || cloudUrl.pathname !== '/postgres' ||
    localUrl.hostname !== 'localhost') throw new Error('Database target mismatch.');
  const db = await new DataSource({ type: 'postgres', url: cloudUrl.toString(), ssl: { rejectUnauthorized: false },
    entities: [JobPostingEntity], synchronize: false }).initialize();
  const run = randomUUID().replaceAll('-', '');
  const dump = resolve(root, `db/supabase_public_before_cloud_ai_20261204_${run}.dump`);
  const statePath = resolve(root, '.buildlog/cloud-presentation-state.json');
  let restore: DataSource | undefined;
  let admin: DataSource | undefined;
  let createdRestore = false;
  const restoreName = `specmoa_restore_${run}`;
  try {
    const tables = (await db.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).map((row: any) => row.tablename);
    const runner = db.createQueryRunner();
    await runner.startTransaction('REPEATABLE READ');
    await runner.query("SET TIME ZONE 'UTC'");
    let original: Awaited<ReturnType<typeof baseline>>;
    try {
      const [{ snapshot }] = await runner.query('SELECT pg_export_snapshot() AS snapshot');
      original = await baseline(runner, tables);
      pg('pg_dump', cloudUrl, ['--format=custom', '--no-owner', '--no-acl', '--schema=public', `--snapshot=${snapshot}`, `--file=${dump}`]);
      await runner.commitTransaction();
    } catch (error) { await runner.rollbackTransaction(); throw error; }
    finally { await runner.release(); }
    const maintenance = new URL(localUrl); maintenance.pathname = '/postgres';
    admin = await new DataSource({ type: 'postgres', url: maintenance.toString() }).initialize();
    await admin.query(`CREATE DATABASE ${identifier(restoreName)}`); createdRestore = true;
    const restoreUrl = new URL(localUrl); restoreUrl.pathname = `/${restoreName}`;
    restore = await new DataSource({ type: 'postgres', url: restoreUrl.toString() }).initialize();
    await restore.query("SET TIME ZONE 'UTC'");
    await restore.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    const list = pg('pg_restore', restoreUrl, ['--list', dump]).split(/\r?\n/)
      .filter(line => !/\bSCHEMA - public\b/.test(line)).join('\n');
    const listPath = resolve(root, `.buildlog/restore-${run}.list`);
    await writeFile(listPath, list);
    pg('pg_restore', restoreUrl, ['--no-owner', '--no-acl', '--exit-on-error', '--single-transaction', `--use-list=${listPath}`, '--dbname', restoreName, dump]);
    if (JSON.stringify(await baseline(restore, tables)) !== JSON.stringify(original!)) throw new Error('Backup restore mismatch; cloud left unchanged.');
    const sha256 = createHash('sha256').update(await readFile(dump)).digest('hex');
    const people = validatedPresentationPersonas();
    let managed: { accounts: { email: string; userId: string }[] } | undefined;
    try { managed = JSON.parse(await readFile(statePath, 'utf8')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    const localPresentation = parse(await readFile(resolve(root, 'server/.env.presentation.local')));
    const source = await new DataSource({ type: 'postgres', url: localPresentation.DATABASE_URL }).initialize();
    const accounts: { email: string; userId: string }[] = [];
    try {
      await db.transaction(async manager => {
        const existingJobs = await manager.getRepository(JobPostingEntity).countBy({ source: 'presentation' });
        if (existingJobs !== 0 && existingJobs !== 40) throw new Error('Partial existing presentation feed; no overwrite performed.');
        if (!existingJobs) await importJobs(manager.getRepository(JobPostingEntity), new PresentationJobSource(), new Date());
        for (const person of people) {
          const existing = await manager.query('SELECT id FROM users WHERE email=$1', [person.email]);
          if (existing.length) {
            if (!managed?.accounts.some(item => item.email === person.email && item.userId === existing[0].id)) throw new Error('Unowned cloud account collision; no overwrite performed.');
            accounts.push({ email: person.email, userId: existing[0].id });
            continue;
          }
          const [localUser] = await source.query('SELECT * FROM users WHERE email=$1', [person.email]);
          if (!localUser?.passwordHash) throw new Error('Local fictional account missing.');
          const specs = await source.query('SELECT type, title, data FROM user_specs WHERE "userId"=$1 ORDER BY id', [localUser.id]);
          if (specs.length !== person.specs.length) throw new Error('Fictional spec count mismatch.');
          const [{ id }] = await manager.query('INSERT INTO users (email,"displayName","authProvider","passwordHash") VALUES ($1,$2,$3,$4) RETURNING id',
            [person.email, localUser.displayName, 'local', localUser.passwordHash]);
          for (const spec of specs) await manager.query('INSERT INTO user_specs ("userId",type,title,data) VALUES ($1,$2,$3,$4)', [id, spec.type, spec.title, spec.data]);
          const profiles = await source.query('SELECT preferences FROM user_profiles WHERE "userId"=$1', [localUser.id]);
          await manager.query('INSERT INTO user_profiles ("userId",preferences) VALUES ($1,$2)', [id, profiles[0]?.preferences ?? {}]);
          accounts.push({ email: person.email, userId: id });
        }
        // Added records are allowed; every pre-existing row must remain byte-for-byte equivalent.
        for (const table of tables) {
          const current = await baseline({ query: (sql, args) => manager.query(sql, args) }, [table]);
          const hashes = new Map(current[table].map(item => [item.id, item.hash]));
          if (original![table].some(item => hashes.get(item.id) !== item.hash)) throw new Error(`Existing data changed in ${table}; transaction rolled back.`);
        }
      });
    } finally { await source.destroy(); }
    const state = { accounts, backup: dump, sha256, bytes: (await stat(dump)).size,
      restoreVerified: true, existingRowsPreserved: true, presentationJobs: 40, migrationsNeeded: 0,
      checkedAt: new Date().toISOString() };
    await mkdir(resolve(root, '.buildlog'), { recursive: true });
    await writeFile(statePath, JSON.stringify(state, null, 2));
    console.log(JSON.stringify({ ...state, accounts: accounts.length }));
  } finally {
    await restore?.destroy();
    if (createdRestore) await admin?.query(`DROP DATABASE ${identifier(restoreName)} WITH (FORCE)`);
    await admin?.destroy();
    await db.destroy();
  }
}
main().catch(error => {
  console.error(error instanceof Error && !/postgres|password|connect|SELECT|INSERT|ssl/i.test(error.message)
    ? error.message : 'Cloud preparation failed; credentials and row contents were not printed.');
  process.exitCode = 1;
});
