import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { DataSource } from 'typeorm';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JobPostingEntity } from './entities/job-posting.entity';
import { importJobs } from './job-import';
import { PresentationJobSource } from './providers/presentation-job.source';

export const presentationEnvPath = resolve(__dirname, '../../.env.presentation.local');
const marker = 'specmoa-isolated-presentation-v1';

export function assertPresentationDatabase(value: string) {
  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.search || url.hash || !/^\/specmoa_presentation_[a-f0-9]{32}$/.test(url.pathname)) {
    throw new Error('An isolated local presentation database is required.');
  }
  return url;
}

export async function loadPresentationEnvironment() {
  const env = parse(await readFile(presentationEnvPath));
  assertPresentationDatabase(env.DATABASE_URL);
  if (env.PRESENTATION_ENV !== marker || env.JWT_SECRET?.length < 32 || !env.JWT_SECRET) {
    throw new Error('Invalid presentation environment.');
  }
  Object.assign(process.env, env, {
    NODE_ENV: 'test', DB_SCHEMA: 'public', DB_SSL: 'false', DB_SYNC: 'false',
    JOBS_SOURCE: 'presentation', AI_DEMO_ENABLED: 'false', GEMINI_API_KEY: '',
    QNET_SERVICE_KEY: '', EXTERNAL_CERT_API_KEY: '',
    PRESENTATION_AI_ENABLED: 'false',
  });
  const db = await new DataSource({ type: 'postgres', url: env.DATABASE_URL }).initialize();
  try {
    const rows = await db.query('SELECT shobj_description(oid, $1) AS marker FROM pg_database WHERE datname = current_database()', ['pg_database']);
    if (rows[0]?.marker !== marker) throw new Error('Presentation database marker mismatch.');
  } finally { await db.destroy(); }
  let ai: Record<string, string>;
  try { ai = parse(await readFile(resolve(__dirname, '../../.env.presentation-ai.local'))); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  if (ai.PRESENTATION_AI_ENABLED === 'true') {
    const privateConfig = parse(await readFile(resolve(__dirname, '../../.env')));
    if (!privateConfig.GEMINI_API_KEY?.trim()) throw new Error('Gemini key is required for opted-in presentation AI.');
    Object.assign(process.env, { PRESENTATION_AI_ENABLED: 'true', GEMINI_API_KEY: privateConfig.GEMINI_API_KEY,
      GEMINI_MODEL: ai.GEMINI_MODEL || privateConfig.GEMINI_MODEL || 'gemini-3.5-flash-lite' });
  }
}

export async function createPresentationApp() {
  const { AppModule } = await import('../app.module');
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  app.enableCors({ origin: true });
  app.enableShutdownHooks();
  return app;
}

export async function preparePresentation() {
  try {
    await readFile(presentationEnvPath);
    await loadPresentationEnvironment();
    return { reused: true, environmentFile: presentationEnvPath, dataReset: false };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const local = parse(await readFile(resolve(__dirname, '../../.env')));
  const url = new URL(local.DATABASE_URL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.search || url.hash ||
      !['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Local PostgreSQL credentials are required.');
  const name = `specmoa_presentation_${randomUUID().replaceAll('-', '')}`;
  const target = new URL(url); target.pathname = `/${name}`;
  assertPresentationDatabase(target.toString());
  const maintenance = new URL(url); maintenance.pathname = '/postgres';
  const admin = await new DataSource({ type: 'postgres', url: maintenance.toString() }).initialize();
  let created = false;
  let complete = false;
  let app: Awaited<ReturnType<typeof createPresentationApp>> | undefined;
  try {
    await admin.query(`CREATE DATABASE "${name}"`); created = true;
    await admin.query(`COMMENT ON DATABASE "${name}" IS '${marker}'`);
    const secret = randomBytes(48).toString('hex');
    Object.assign(process.env, {
      DATABASE_URL: target.toString(), NODE_ENV: 'test', DB_SCHEMA: 'public', DB_SYNC: 'true', DB_SSL: 'false',
      JWT_SECRET: secret, JOBS_SOURCE: 'presentation', AI_DEMO_ENABLED: 'false', GEMINI_API_KEY: '',
      QNET_SERVICE_KEY: '', EXTERNAL_CERT_API_KEY: '',
    });
    // Synchronization is permitted only on the database this invocation just created.
    app = await createPresentationApp();
    await app.init();
    await importJobs(app.get(DataSource).getRepository(JobPostingEntity), new PresentationJobSource(), new Date());
    const count = await app.get(DataSource).getRepository(JobPostingEntity).countBy({ source: 'presentation' });
    if (count !== 40) throw new Error('Presentation dataset is incomplete.');
    await app.close(); app = undefined;
    await writeFile(presentationEnvPath, [
      `PRESENTATION_ENV=${marker}`, `DATABASE_URL=${target.toString()}`, `JWT_SECRET=${secret}`,
      'NODE_ENV=test', 'DB_SCHEMA=public', 'DB_SYNC=false', 'DB_SSL=false',
      'JOBS_SOURCE=presentation', 'AI_DEMO_ENABLED=false', 'PORT=3102', '',
    ].join('\n'), { flag: 'wx', mode: 0o600 });
    complete = true;
    return { reused: false, environmentFile: presentationEnvPath, jobCount: count, originalDatabaseChanged: false };
  } finally {
    if (app) await app.close();
    if (created && !complete) {
      // The name is generated above, never read from user configuration.
      await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
    }
    await admin.destroy();
  }
}
