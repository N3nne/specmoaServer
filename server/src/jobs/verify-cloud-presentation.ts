import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { validatedPresentationPersonas } from './presentation-personas';

const base = 'https://specmoa-api.onrender.com';
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`).join(',')}}`;
  return JSON.stringify(value);
}
async function main() {
  const credentials = parse(await readFile(resolve(__dirname, '../../.env.presentation-accounts.local')));
  const selected = process.argv.slice(2);
  if (selected.some(key => !['a', 'b', 'c'].includes(key))) throw new Error('Unknown fictional account selection.');
  const path = resolve(__dirname, '../../../.buildlog/cloud-ai-qa-state.json');
  let results: any[] = [];
  if (selected.length) {
    try { const saved = JSON.parse(await readFile(path, 'utf8')); if (saved.base === base) results = saved.results; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
  const request = async (path: string, token?: string, body?: object) => {
    const response = await fetch(`${base}${path}`, { method: body ? 'POST' : 'GET',
      signal: AbortSignal.timeout(90000), headers: { 'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok) throw new Error(`Cloud check HTTP ${response.status}: ${path}`);
    return response.json();
  };
  await request('/health');
  for (const person of validatedPresentationPersonas().filter(person => !selected.length || selected.includes(person.key))) {
    const login = await request('/auth/login', undefined, { email: person.email, password: credentials.PASSWORD });
    try {
      const specs = await request('/specs?limit=100', login.accessToken);
      const actual = specs.items.map((spec: any) => stable({ type: spec.type, data: spec.data })).sort();
      const expected = person.specs.map(stable).sort();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Fictional fixture changed; stopped before external transmission.');
      const jobs = await request('/jobs?limit=100', login.accessToken);
      const availability = await request('/jobs/ai-status', login.accessToken);
      if (jobs.source !== 'presentation' || jobs.total !== 40 || !availability.enabled) throw new Error('Cloud configuration mismatch.');
      const result = await request('/jobs/ai-recommendations', login.accessToken, { allowExternalProcessing: true });
      if (result.method !== 'gemini-grounded-v1' || !result.recommendations.length || result.recommendations.length > 3) throw new Error('Cloud AI returned no grounded recommendations.');
      if (!result.recommendations.some((item: any) => person.desiredOccupations.includes(item.job.occupation))) throw new Error('Cloud scenario recommendation mismatch.');
      const owned = new Set(specs.items.map((spec: any) => spec.id));
      const knownJobs = new Set(jobs.items.map((job: any) => job.id));
      for (const item of result.recommendations) {
        if (!knownJobs.has(item.jobId) || !item.reasons.length || item.reasons.some((reason: any) => !owned.has(reason.specId))) throw new Error('Cloud evidence ownership mismatch.');
      }
      const cached = await request('/jobs/ai-recommendations', login.accessToken, { allowExternalProcessing: true });
      if (!cached.cached || cached.providerCalled) throw new Error('Cloud cache check failed.');
      results = results.filter(item => item.account !== person.key);
      results.push({ account: person.key, jobCount: jobs.total, specCount: specs.total,
        providerCalled: result.providerCalled, model: result.model, usage: result.usage,
        recommendations: result.recommendations.map((item: any) => ({ occupation: item.job.occupation, reasonCount: item.reasons.length })),
        cacheVerified: true, ownedEvidenceVerified: true });
      await writeFile(resolve(__dirname, '../../../.buildlog/cloud-ai-qa-state.json'), JSON.stringify({ base, results, complete: false, checkedAt: new Date().toISOString() }, null, 2));
      console.log(JSON.stringify(results[results.length - 1]));
    } finally { await request('/auth/logout', undefined, { refreshToken: login.refreshToken }); }
  }
  await writeFile(resolve(__dirname, '../../../.buildlog/cloud-ai-qa-state.json'), JSON.stringify({ base, results,
    complete: ['a', 'b', 'c'].every(key => results.some(item => item.account === key)), checkedAt: new Date().toISOString() }, null, 2));
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Cloud verification stopped; no secrets printed.'); process.exitCode = 1; });
