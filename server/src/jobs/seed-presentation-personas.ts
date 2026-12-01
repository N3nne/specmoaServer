import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { DataSource } from 'typeorm';
import { createPresentationApp, loadPresentationEnvironment } from './presentation-environment';
import { validatedPresentationPersonas } from './presentation-personas';

const manifestPath = resolve(__dirname, '../../../.buildlog/presentation-personas.json');
const credentialsPath = resolve(__dirname, '../../.env.presentation-accounts.local');
type SavedPerson = { key: string; userId: string; email: string };

async function main() {
  await loadPresentationEnvironment();
  const database = new URL(process.env.DATABASE_URL!).pathname;
  let saved: { database: string; accounts: SavedPerson[] } | undefined;
  try { saved = JSON.parse(await readFile(manifestPath, 'utf8')); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  if (saved && saved.database !== database) throw new Error('Persona manifest belongs to another database.');
  let password: string;
  try { password = parse(await readFile(credentialsPath)).PASSWORD; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    password = process.env.PRESENTATION_ACCOUNT_PASSWORD ?? '';
  }
  if (!password || password.length < 8 || /[\r\n]/.test(password)) throw new Error('Set a local presentation password of at least 8 characters.');
  const app = await createPresentationApp();
  const created: SavedPerson[] = [];
  const accounts: SavedPerson[] = [];
  const summaries: object[] = [];
  let committed = false;
  let db: DataSource | undefined;
  try {
    await app.listen(0, '127.0.0.1');
    db = app.get<DataSource>(DataSource);
    const base = await app.getUrl();
    const request = async (path: string, token?: string, body?: object) => {
      const response = await fetch(`${base}${path}`, { method: body ? 'POST' : 'GET',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error(`Presentation account request failed: ${response.status}`);
      return response.json();
    };
    for (const person of validatedPresentationPersonas()) {
      const existing = await db.query('SELECT id FROM users WHERE email=$1', [person.email]);
      if (saved && !existing.length) throw new Error('A previously managed account is missing. Refusing to recreate a deleted account automatically.');
      let registered: { refreshToken: string } | undefined;
      if (existing.length) {
        if (!saved?.accounts.some(row => row.email === person.email && row.userId === existing[0].id)) {
          throw new Error('An unowned account already uses a presentation email. No overwrite performed.');
        }
      } else {
        const user = await request('/auth/register', undefined, { email: person.email, displayName: person.displayName, password });
        created.push({ key: person.key, userId: user.user.id, email: person.email });
        registered = user;
        for (const spec of person.specs) await request('/specs', user.accessToken, spec);
        const profile = { desiredOccupations: person.desiredOccupations };
        const prefs = await fetch(`${base}/career/preferences`, { method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.accessToken}` },
          body: JSON.stringify(profile), signal: AbortSignal.timeout(15000) });
        if (!prefs.ok) throw new Error('Could not save desired occupations.');
      }
      // Validate each account using the same login endpoint as the app.
      const login = await request('/auth/login', undefined, { email: person.email, password });
      const specs = await request('/specs?limit=100', login.accessToken);
      const certs = specs.items.filter((spec: { type: string }) => spec.type === 'certification');
      if (certs.length < 2 || certs.length > 4) throw new Error('Presentation certificate count must be 2 to 4.');
      const recommendations = await request('/jobs/recommendations', login.accessToken);
      if (recommendations.state !== 'ranked' || !person.desiredOccupations.includes(recommendations.items[0].job.occupation)) {
        throw new Error('Presentation recommendation does not match the intended scenario.');
      }
      accounts.push({ key: person.key, userId: login.user.id, email: person.email });
      summaries.push({ key: person.key, email: person.email, displayName: person.displayName,
        specCount: specs.total, certificateCount: certs.length,
        topOccupation: recommendations.items[0].job.occupation, loginVerified: true, reused: existing.length > 0 });
      await request('/auth/logout', undefined, { refreshToken: login.refreshToken });
      if (registered) await request('/auth/logout', undefined, { refreshToken: registered.refreshToken });
    }
    // Persist ownership metadata, never tokens. Reruns preserve edited profiles.
    await mkdir(resolve(manifestPath, '..'), { recursive: true });
    try { await readFile(credentialsPath); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      await writeFile(credentialsPath, `PASSWORD=${password}\n`, { flag: 'wx', mode: 0o600 });
    }
    if (!saved) await writeFile(manifestPath, JSON.stringify({ database, accounts }, null, 2), { flag: 'wx' });
    committed = true;
    console.log(JSON.stringify({ localOnly: true, cloudChanged: false, fictional: true, accounts: summaries }, null, 2));
  } finally {
    try {
      if (!committed && db) for (const account of created) {
        await db.query('DELETE FROM users WHERE id=$1 AND email=$2', [account.userId, account.email]);
      }
    } finally { password = ''; await app.close(); }
  }
}

main().catch(() => {
  console.error('Presentation account setup failed. Newly created accounts were cleaned when possible; existing profiles were not overwritten. No passwords/tokens were printed.');
  process.exitCode = 1;
});
