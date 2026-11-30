import { UserSpecEntity } from '../specs/entities/user-spec.entity';
import { JobPostingEntity } from './entities/job-posting.entity';
import { compareJob, JobMatchCheck } from './job-match';
import { JobStatus, jobStatus } from './job.types';
import { textSimilarities } from './job-text-similarity';

type Spec = Pick<UserSpecEntity, 'id' | 'type' | 'data'>;
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const weights = { required: 20, preferred: 10, keywords: 20, text: 50 } as const;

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
  const similarities = textSimilarities(open, specs);
  const evaluated = open.map(job => {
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
    const textMatch = similarities.get(job.id)!;
    const relevant = evidence.some(check => check.kind !== 'language_score') || matchedKeywords.length > 0 || textMatch.similarity >= .05;
    const conflicts = checks.filter(check => check.required && check.status === 'not_confirmed');
    return { jobId: job.id, comparison,
      score: Math.round((required.points + preferred.points + keywordScore.points + weights.text * textMatch.similarity) * 100) / 100,
      components: { required, preferred, keywords: keywordScore,
        text: { weight: weights.text, similarity: textMatch.similarity, points: weights.text * textMatch.similarity } }, matchedKeywords,
      textMatch,
      evidenceSpecIds: [...new Set([...evidence.flatMap(check => check.evidenceSpecIds),
        ...matchedKeywords.flatMap(match => match.evidenceSpecIds),
        ...textMatch.evidence.map(item => item.specId)])].sort(),
      reasons: [...evidence.map(check => ({ condition: check.condition, reason: check.reason,
        evidenceSpecIds: check.evidenceSpecIds })),
        ...(textMatch.similarity >= .05 ? [{ condition: '입력 내용과 공고 표현의 유사성',
          reason: '등록한 본문·전공·역할·기술 등의 표현이 공고와 겹칩니다. 문맥·부정문·숙련도까지 이해한 AI 판정은 아닙니다.',
          evidenceSpecIds: [...new Set(textMatch.evidence.map(item => item.specId))] }] : [])],
      requiredConflicts: conflicts,
      unknownConditions: checks.filter(check => check.status === 'unknown'),
      relevant,
    };
  });
  const matched = evaluated.filter(item => item.relevant);
  // Unrelated input can still explore the dataset, but must not masquerade as a confident match.
  const exploratory = specs.length > 0 && matched.length === 0;
  const ranked = exploratory ? evaluated.map(item => ({ ...item, score: 0 })) : matched;
  ranked.sort((a, b) => Number(a.requiredConflicts.length > 0) - Number(b.requiredConflicts.length > 0)
    || b.score - a.score || a.unknownConditions.length - b.unknownConditions.length
    || a.jobId.localeCompare(b.jobId));
  return {
    method: 'evidence-ranking-v2', asOf: now.toISOString(),
    scoreMeaning: '등록 정보에서 확인한 조건 및 키워드 관련도 점수입니다. 합격 확률이나 역량 점수가 아닙니다.',
    policy: { weights, conflictsSortedLast: true, missingMeans: 'unknown', externalAiTransmission: false,
      matching: 'exact conditions + corpus-weighted lexical text similarity; not semantic AI' },
    recommendationNotice: exploratory ? '입력과 충분히 유사한 공고를 찾지 못해 탐색용 공고를 표시합니다. 높은 적합도를 뜻하지 않습니다.' : '',
    candidateCount: open.length, relevantCount: matched.length, total: ranked.length, limit, offset,
    state: specs.length === 0 ? 'no_specs' : exploratory && ranked.length ? 'exploratory' : ranked.length ? 'ranked' : 'no_evidence',
    items: ranked.slice(offset, offset + limit).map(({ relevant: _relevant, ...item }, index) => ({ rank: offset + index + 1, ...item })),
  };
}
