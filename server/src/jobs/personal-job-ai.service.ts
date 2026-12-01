import { createHash } from 'node:crypto';
import { BadGatewayException, HttpException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiClient, GEMINI_MODELS, DEFAULT_GEMINI_MODEL } from '../ai/gemini.client';
import { RecommendationInput } from '../ai/demo-recommendation-data';
import { validateRecommendations } from '../ai/recommendation-output';
import { prepareSpecAnalysis } from '../career/spec-analysis-context';
import { UserSpecEntity } from '../specs/entities/user-spec.entity';
import { JobPostingEntity } from './entities/job-posting.entity';
import { compareJob } from './job-match';
import { jobStatus } from './job.types';

export function personalAiInput(specs: UserSpecEntity[], jobs: JobPostingEntity[], now: Date) {
  if (specs.length > 100 || jobs.length > 40) throw new ServiceUnavailableException('발표용 AI 입력 한도를 초과했습니다.');
  const specIds = new Map<string, string>();
  const jobIds = new Map<string, string>();
  const input: RecommendationInput = { profileId: 'presentation-user', specs: [], jobs: [] };
  for (const [index, spec] of [...specs].sort((a, b) => a.id.localeCompare(b.id)).entries()) {
    const id = `s${index + 1}`;
    specIds.set(id, spec.id);
    const analysis = prepareSpecAnalysis(spec);
    const fields: Record<string, string> = { type: spec.type };
    for (const fact of analysis.facts) {
      if (['school', 'company', 'issuer', 'organizer', 'institution'].includes(fact.field)) continue;
      const value = Array.isArray(fact.value) ? fact.value.join(', ') : String(fact.value);
      const sanitized = value.replace(/https?:\/\/\S+|\S+@\S+|\b\d[\d-]{6,}\b/g, '[제외]');
      if (sanitized.length > 2000) throw new ServiceUnavailableException('AI 분석용 스펙 본문이 너무 깁니다.');
      fields[fact.path] = sanitized;
    }
    if (Object.keys(fields).length > 1) input.specs.push({ id, fields });
  }
  for (const [index, job] of [...jobs].sort((a, b) => a.id.localeCompare(b.id)).entries()) {
    if (!job.synthetic || jobStatus(job, now) !== 'open') continue;
    const id = `j${index + 1}`;
    jobIds.set(id, job.id);
    input.jobs.push({ id, companyName: '', metadata: { region: job.region,
      experienceLevel: job.experienceLevel, employmentType: job.employmentType },
      fields: { title: job.title, description: job.description ?? '', keywords: job.keywords.join(', '),
        requirements: (job.requirements ?? []).map(rule => `${rule.required ? '필수' : '우대'}: ${rule.name}${rule.minimumScore === undefined ? '' : ` ${rule.minimumScore}점 이상`}`).join('\n') },
      comparison: compareJob(job, specs, now),
    });
  }
  return { input, specIds, jobIds };
}

type Analysis = Awaited<ReturnType<GeminiClient['analyze']>>;

@Injectable()
export class PersonalJobAiService {
  private readonly cache = new Map<string, { expires: number; value: Analysis; generatedAt: string }>();
  private readonly pending = new Map<string, Promise<Analysis>>();
  private attempts = 0;
  private day = '';
  private busy = false;
  private cooldown = 0;
  private readonly callers = new Map<string, number>();

  constructor(private readonly config: ConfigService, private readonly client: GeminiClient) {}

  availability() {
    const enabled = this.config.get('PRESENTATION_AI_ENABLED') === 'true' &&
      this.config.get('NODE_ENV') !== 'production' && this.config.get('JOBS_SOURCE') === 'presentation' &&
      this.config.get('PRESENTATION_ENV') === 'specmoa-isolated-presentation-v1' &&
      !!this.config.get<string>('GEMINI_API_KEY', '').trim() &&
      GEMINI_MODELS.includes(this.config.get<string>('GEMINI_MODEL', DEFAULT_GEMINI_MODEL));
    return { enabled, mode: 'personal', profileLabel: '내 스펙 기반 Gemini 추천',
      profileSummary: '등록한 스펙과 가상 공고 40개를 비교합니다.' };
  }

  async recommend(userId: string, specs: UserSpecEntity[], jobs: JobPostingEntity[], now = new Date()) {
    if (this.config.get('PRESENTATION_AI_ENABLED') !== 'true' || this.config.get('NODE_ENV') === 'production' ||
        this.config.get('JOBS_SOURCE') !== 'presentation' ||
        this.config.get('PRESENTATION_ENV') !== 'specmoa-isolated-presentation-v1') {
      throw new ServiceUnavailableException('발표용 Gemini 분석이 활성화되지 않았습니다.');
    }
    const apiKey = this.config.get<string>('GEMINI_API_KEY', '').trim();
    const model = this.config.get<string>('GEMINI_MODEL', DEFAULT_GEMINI_MODEL);
    if (!apiKey || !GEMINI_MODELS.includes(model)) throw new ServiceUnavailableException('Gemini 키와 모델 설정을 확인해주세요.');
    const { input, specIds, jobIds } = personalAiInput(specs, jobs, now);
    if (!input.specs.length || !input.jobs.length) return { method: 'gemini-grounded-v1', state: 'empty',
      recommendations: [], cached: false, providerCalled: false, usage: null, model };
    const day = new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
    if (this.day !== day) { this.day = day; this.attempts = 0; this.callers.clear(); this.cache.clear(); }
    const payload = JSON.stringify({ specs: input.specs, jobs: input.jobs.map(job => ({ id: job.id,
      fields: job.fields, checks: job.comparison.checks.map(({ condition, required, status }) => ({ condition, required, status })) })) });
    if (Buffer.byteLength(payload, 'utf8') > 62000) throw new ServiceUnavailableException('AI 입력 크기 한도를 초과했습니다.');
    const key = createHash('sha256').update(`${userId}:${model}:${payload}`).digest('hex');
    const hit = this.cache.get(key);
    let result: Analysis;
    let cached = false;
    let called = false;
    let generatedAt = hit?.generatedAt ?? new Date().toISOString();
    if (hit && hit.expires > Date.now()) { result = structuredClone(hit.value); cached = true; }
    else if (this.pending.has(key)) { result = structuredClone(await this.pending.get(key)!); cached = true; }
    else {
      if (this.busy || Date.now() < this.cooldown || this.attempts >= 12 || (this.callers.get(userId) ?? 0) >= 4) {
        throw new HttpException('발표용 AI 호출 제한에 도달했습니다. 잠시 후 다시 시도해주세요.', 429);
      }
      this.busy = true; this.attempts++; this.callers.set(userId, (this.callers.get(userId) ?? 0) + 1);
      const work = this.client.analyze(input, { apiKey, model }, 64000, true).then(result => {
        validateRecommendations({ recommendations: result.recommendations }, input);
        return result;
      });
      this.pending.set(key, work);
      try {
        result = await work;
        // Validate again at the service boundary, including injected test providers.
        validateRecommendations({ recommendations: result.recommendations }, input);
        generatedAt = new Date().toISOString();
        this.cache.set(key, { expires: Date.now() + 15 * 60000, value: structuredClone(result), generatedAt });
        if (this.cache.size > 30) this.cache.delete(this.cache.keys().next().value!);
        called = true;
      } catch (error) {
        if (error instanceof HttpException) {
          if (error.getStatus() === 429) this.cooldown = Date.now() + 60000;
          throw error;
        }
        throw new BadGatewayException('AI 추천 근거를 확인하지 못했습니다.');
      } finally { this.busy = false; this.pending.delete(key); }
    }
    const recommendations = result.recommendations.map((recommendation, index) => ({
      rank: index + 1, jobId: jobIds.get(recommendation.jobId)!, cautions: recommendation.cautions,
      reasons: recommendation.reasons.map(reason => ({ ...reason, specId: specIds.get(reason.specId)! })),
    }));
    return { method: 'gemini-grounded-v1', state: recommendations.length ? 'ranked' : 'no_evidence',
      recommendations, cached, providerCalled: called, generatedAt, model,
      usage: { ...result.usage, scope: cached ? 'original_generation' : 'this_request' },
      notice: 'Gemini가 사용자 입력과 가상 공고의 관련성을 분석한 결과입니다. 인용 근거는 검사했으나 설명은 틀릴 수 있으며 합격 확률이나 공식 인증이 아닙니다.' };
  }
}
