import { UserSpecEntity } from '../specs/entities/user-spec.entity';
import { JobPostingEntity } from './entities/job-posting.entity';
import { compareJob, JobMatchCheck } from './job-match';
import { JobStatus, jobStatus } from './job.types';

type Spec = Pick<UserSpecEntity, 'id' | 'type' | 'data'>;
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const weights = { required: 40, preferred: 20, keywords: 40 } as const;

function uniqueChecks(checks: JobMatchCheck[]) {
  return [...new Map(checks.map(check => [
    `${check.kind}:${normalize(check.condition)}:${check.required}`, check,
  ])).values()];
}

function conditionScore(checks: JobMatchCheck[], weight: number) {
  const comparable = checks.filter(check => check.status !== 'not_required');
  const confirmed = comparable.filter(check => check.status === 'confirmed').length;
  return { weight, confirmed, total: comparable.length,
    points: comparable.length ? weight * confirmed / comparable.length : 0 };
}

// An evidence ranking, not a prediction of ability, eligibility, or hiring outcome.
export function recommendJobs(jobs: JobPostingEntity[], specs: Spec[], now: Date, limit = 5, offset = 0) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error('Invalid recommendation limit');
  if (!Number.isInteger(offset) || offset < 0 || offset > 100000) throw new Error('Invalid recommendation offset');
  const tokens = new Map<string, Set<string>>();
  for (const spec of specs) {
    for (const field of ['skills', 'keywords']) {
      const values = spec.data[field];
      if (!Array.isArray(values)) continue;
      for (const value of values) {
        if (typeof value !== 'string' || !value.trim()) continue;
        const key = normalize(value);
        const ids = tokens.get(key) ?? new Set<string>();
        ids.add(spec.id);
        tokens.set(key, ids);
      }
    }
  }
  const open = [...new Map(jobs.filter(job => jobStatus(job, now) === JobStatus.OPEN)
    .map(job => [job.id, job])).values()];
  const ranked = open.map(job => {
    const comparison = compareJob(job, specs, now);
    const checks = uniqueChecks(comparison.checks);
    const required = conditionScore(checks.filter(check => check.required), weights.required);
    const preferred = conditionScore(checks.filter(check => !check.required), weights.preferred);
    const keywords = [...new Map(job.keywords.filter(word => word.trim())
      .map(word => [normalize(word), word])).entries()];
    const matchedKeywords = keywords.filter(([key]) => tokens.has(key))
      .map(([key, keyword]) => ({ keyword, evidenceSpecIds: [...tokens.get(key)!].sort() }));
    const keywordScore = { weight: weights.keywords, confirmed: matchedKeywords.length,
      total: keywords.length, points: keywords.length ? weights.keywords * matchedKeywords.length / keywords.length : 0 };
    const evidence = checks.filter(check => check.status === 'confirmed' &&
      !['education', 'experience'].includes(check.kind));
    // A generic degree alone must not recommend unrelated occupations.
    const relevant = evidence.some(check => check.kind !== 'language_score') || matchedKeywords.length > 0;
    const conflicts = checks.filter(check => check.required && check.status === 'not_confirmed');
    return { jobId: job.id, comparison,
      score: Math.round((required.points + preferred.points + keywordScore.points) * 100) / 100,
      components: { required, preferred, keywords: keywordScore }, matchedKeywords,
      evidenceSpecIds: [...new Set([...evidence.flatMap(check => check.evidenceSpecIds),
        ...matchedKeywords.flatMap(match => match.evidenceSpecIds)])].sort(),
      reasons: evidence.map(check => ({ condition: check.condition, reason: check.reason,
        evidenceSpecIds: check.evidenceSpecIds })),
      requiredConflicts: conflicts,
      unknownConditions: checks.filter(check => check.status === 'unknown'),
      relevant,
    };
  }).filter(item => item.relevant);
  ranked.sort((a, b) => Number(a.requiredConflicts.length > 0) - Number(b.requiredConflicts.length > 0)
    || b.score - a.score || a.unknownConditions.length - b.unknownConditions.length
    || a.jobId.localeCompare(b.jobId));
  return {
    method: 'evidence-ranking-v1', asOf: now.toISOString(),
    scoreMeaning: '등록 정보에서 확인한 조건 및 키워드 관련도 점수입니다. 합격 확률이나 역량 점수가 아닙니다.',
    policy: { weights, conflictsSortedLast: true, missingMeans: 'unknown', externalAiTransmission: false,
      matching: 'NFKC/case/whitespace normalized exact match; no inferred synonyms' },
    candidateCount: open.length, relevantCount: ranked.length, limit, offset,
    state: specs.length === 0 ? 'no_specs' : ranked.length ? 'ranked' : 'no_evidence',
    items: ranked.slice(offset, offset + limit).map(({ relevant: _relevant, ...item }, index) => ({ rank: offset + index + 1, ...item })),
  };
}
