import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { createPresentationApp, loadPresentationEnvironment } from './presentation-environment';
import { validatedPresentationPersonas } from './presentation-personas';
import { GeminiClient } from '../ai/gemini.client';

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`).join(',')}}`;
  return JSON.stringify(value);
}

async function verify() {
  await loadPresentationEnvironment();
  const config = parse(await readFile(resolve(__dirname, '../../.env.presentation-accounts.local')));
  const app = await createPresentationApp();
  const results: object[] = [];
  try {
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const request = async (path: string, token?: string, body?: object) => {
      const res = await fetch(`${base}${path}`, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(60000),
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!res.ok) throw new Error(`AI verification HTTP ${res.status}; no automatic retry performed.`);
      return res.json();
    };
    const selected = process.argv.slice(2);
    if (selected.some(key => !['a', 'b', 'c'].includes(key))) throw new Error('Unknown fictional account.');
    for (const person of validatedPresentationPersonas().filter(person => !selected.length || selected.includes(person.key))) {
      const login = await request('/auth/login', undefined, { email: person.email, password: config.PASSWORD });
      try {
        const stored = await request('/specs?limit=100', login.accessToken);
        const actual = stored.items.map((spec: { type: string; data: object }) => stable({ type: spec.type, data: spec.data })).sort();
        const expected = person.specs.map(spec => stable(spec)).sort();
        if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Profile edited: stopped before transmitting anything except the verified fictional fixture.');
        let result;
        try { result = await request('/jobs/ai-recommendations', login.accessToken, { allowExternalProcessing: true }); }
        catch (error) {
          console.log(JSON.stringify({ account: person.key, diagnostics: app.get<GeminiClient>(GeminiClient).diagnostics }));
          throw error;
        }
        if (result.method !== 'gemini-grounded-v1' || !result.providerCalled || result.usage?.totalTokens === null || !result.recommendations.length) {
          throw new Error('Live provider call or token metadata not confirmed.');
        }
        const cached = await request('/jobs/ai-recommendations', login.accessToken, { allowExternalProcessing: true });
        if (!cached.cached || cached.providerCalled) throw new Error('Cache validation failed.');
        results.push({ account: person.key, method: result.method, model: result.model, usage: result.usage,
          recommendations: result.recommendations.map((item: { job: { occupation: string }; reasons: unknown[] }) => ({
            occupation: item.job.occupation, verifiedReasonCount: item.reasons.length })),
          repeatedRequestUsedCache: true });
        console.log(JSON.stringify(results[results.length - 1]));
      } finally {
        await request('/auth/logout', undefined, { refreshToken: login.refreshToken });
      }
    }
    console.log(JSON.stringify({ liveCalls: results.length, fictionalProfilesOnly: true, cloudChanged: false }));
  } finally { await app.close(); }
}

verify().catch(error => {
  console.error(error instanceof Error && error.message.startsWith('AI verification HTTP')
    ? error.message : 'AI verification stopped. Check enable flag, private key, fictional profile integrity and quota. No secrets were printed.');
  process.exitCode = 1;
});
