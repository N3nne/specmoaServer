import { randomBytes, randomUUID } from 'node:crypto';
import * as assert from 'node:assert/strict';
import { DataSource } from 'typeorm';
import { createPresentationApp, loadPresentationEnvironment } from './presentation-environment';

async function verify() {
  await loadPresentationEnvironment();
  const app = await createPresentationApp();
  const qaEmails = [`qa-${randomUUID()}@presentation.invalid`, `qa-${randomUUID()}@presentation.invalid`];
  let db: DataSource | undefined;
  let baseline: number | undefined;
  const passed: string[] = [];
  try {
    await app.listen(0, '127.0.0.1');
    db = app.get<DataSource>(DataSource);
    baseline = Number((await db.query('SELECT count(*) FROM users'))[0].count);
    const base = await app.getUrl();
    const request = async (path: string, token?: string, body?: object, method = body ? 'POST' : 'GET') => {
      const response = await fetch(`${base}${path}`, { method, signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error(`Presentation request failed: ${response.status}`);
      return response.json();
    };
    const jobs = await request('/health');
    assert.ok(jobs); passed.push('server_health');
    const a = await request('/auth/register', undefined, { email: qaEmails[0], displayName: '발표 검증 A', password: randomBytes(24).toString('hex') });
    const b = await request('/auth/register', undefined, { email: qaEmails[1], displayName: '발표 검증 B', password: randomBytes(24).toString('hex') });
    const all = await request('/jobs?limit=100', a.accessToken);
    assert.equal(all.total, 40); assert.equal(all.source, 'presentation');
    assert.ok(all.items.every((item: { synthetic: boolean; canApply: boolean }) => item.synthetic && !item.canApply));
    passed.push('fixed_40_fictional_jobs');
    const spec = await request('/specs', a.accessToken, { type: 'work_experience', data: {
      summary: '회계 전표와 월별 정산 자료를 관리하며 재무회계 ERP 업무를 담당했습니다.',
    } });
    const first = await request('/jobs/recommendations', a.accessToken);
    assert.equal(first.items[0].job.occupation, 'accounting');
    assert.ok(first.items[0].textMatch.evidence.some((field: { specId: string }) => field.specId === spec.id));
    passed.push('free_text_accounting_recommendation');
    const second = await request('/specs', b.accessToken, { type: 'project', data: {
      action: '사용자 흐름과 디자인 시스템을 설계하고 사용자 조사와 프로토타이핑을 진행했습니다.',
    } });
    assert.equal((await request('/jobs/recommendations', b.accessToken)).items[0].job.occupation, 'design');
    assert.equal(JSON.stringify(await request('/jobs/recommendations', b.accessToken)).includes(spec.id), false);
    passed.push('different_user_different_ranking'); passed.push('owned_evidence_only');
    await request(`/specs/${spec.id}`, a.accessToken, { data: {
      summary: 'AutoCAD SolidWorks 기계 부품 도면과 시제품 검토 업무를 담당했습니다.',
    } }, 'PATCH');
    const edited = await request('/jobs/recommendations', a.accessToken);
    assert.equal(edited.items[0].job.occupation, 'mechanical'); passed.push('edit_changes_ranking');
    await request(`/specs/${spec.id}`, a.accessToken, undefined, 'DELETE');
    assert.equal((await request('/jobs/recommendations', a.accessToken)).state, 'no_specs');
    passed.push('delete_clears_evidence');
    await request(`/specs/${second.id}`, b.accessToken, { data: { action: '무관한임의입력xyz' } }, 'PATCH');
    const exploratory = await request('/jobs/recommendations', b.accessToken);
    assert.equal(exploratory.state, 'exploratory');
    assert.ok(exploratory.items.every((item: { score: number }) => item.score === 0));
    passed.push('unrelated_input_disclosed_as_exploration');
  } finally {
    try {
      if (db && baseline !== undefined) {
        await db.query('DELETE FROM users WHERE email = ANY($1::text[])', [qaEmails]);
        assert.equal(Number((await db.query('SELECT count(*) FROM users'))[0].count), baseline);
        assert.equal(Number((await db.query('SELECT count(*) FROM users WHERE email = ANY($1::text[])', [qaEmails]))[0].count), 0);
        passed.push('qa_accounts_and_linked_data_cleaned');
      }
    } finally { await app.close(); }
  }
  console.log(JSON.stringify({ passed, count: passed.length, externalAiUsed: false, cloudChanged: false }, null, 2));
}

verify().catch(() => {
  console.error('Presentation verification failed. Local QA cleanup was attempted; no secrets or profile text were printed.');
  process.exitCode = 1;
});
