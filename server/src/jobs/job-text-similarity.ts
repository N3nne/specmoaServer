import { UserSpecEntity } from '../specs/entities/user-spec.entity';
import { SPEC_FIELDS } from '../specs/spec-field-policy';
import { JobPostingEntity } from './entities/job-posting.entity';

type Spec = Pick<UserSpecEntity, 'id' | 'type' | 'data'>;

function features(text: string) {
  const result = new Set<string>();
  const cleaned = text.normalize('NFKC').toLowerCase()
    .replace(/https?:\/\/\S+|\S+@\S+|\b\d[\d-]{5,}\b/g, ' ');
  for (const word of cleaned.match(/[a-z][a-z0-9+#.]*|[가-힣]+/g) ?? []) {
    if (/^[a-z]/.test(word)) { result.add(word); continue; }
    if (word.length < 2) continue;
    for (const n of [2, 3]) {
      for (let i = 0; i + n <= word.length; i++) result.add(word.slice(i, i + n));
    }
  }
  return result;
}

export function textSimilarities(jobs: JobPostingEntity[], specs: Spec[]) {
  const fields = specs.flatMap(spec => Object.entries(SPEC_FIELDS[spec.type] ?? {})
    .filter(([key, rule]) => ['text', 'tags'].includes(rule.kind) &&
      !['certificateNumber', 'registrationNumber', 'issuer', 'organizer', 'company', 'school', 'institution', 'grade', 'degree', 'academicStatus'].includes(key))
    .flatMap(([field]) => {
      const value = spec.data[field];
      const text = typeof value === 'string' ? value : Array.isArray(value) ? value.filter(v => typeof v === 'string').join(' ') : '';
      return text.trim() ? [{ specId: spec.id, field: `data.${field}`, terms: features(text.slice(0, 4000)) }] : [];
    }));
  const documents = jobs.map(job => features([job.title, job.description ?? '', ...job.keywords,
    ...(job.requirements ?? []).map(rule => rule.name)].join(' ')));
  const frequency = new Map<string, number>();
  for (const terms of documents) for (const term of terms) frequency.set(term, (frequency.get(term) ?? 0) + 1);
  const idf = (term: string) => .05 + Math.log((documents.length + 1) / ((frequency.get(term) ?? 0) + 1));
  const user = new Set(fields.flatMap(field => [...field.terms]));
  const norm = (terms: Set<string>) => Math.sqrt([...terms].reduce((sum, term) => sum + idf(term) ** 2, 0));
  const userNorm = norm(new Set([...user].filter(term => frequency.has(term))));
  return new Map(jobs.map((job, index) => {
    const terms = documents[index];
    const shared = [...terms].filter(term => user.has(term) && idf(term) > 0);
    const denominator = userNorm * norm(terms);
    const similarity = denominator ? shared.reduce((sum, term) => sum + idf(term) ** 2, 0) / denominator : 0;
    return [job.id, { similarity: Math.min(1, similarity),
      evidence: fields.filter(field => shared.some(term => field.terms.has(term)))
        .map(field => ({ specId: field.specId, field: field.field })),
      sharedTerms: shared.sort().slice(0, 20),
    }];
  }));
}
