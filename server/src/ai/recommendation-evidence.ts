import { RecommendationInput } from './demo-recommendation-data';
import { RECOMMENDATION_SCHEMA, Recommendation, validateGroundedSubset } from './recommendation-output';

type Evidence = { id: string; owner: string; field: string; text: string };

export function evidenceRequest(input: RecommendationInput) {
  const specs: Evidence[] = [];
  const jobs: Evidence[] = [];
  const collect = (owner: string, fields: Record<string, string>, target: Evidence[]) => {
    for (const [field, value] of Object.entries(fields)) {
      if (field === 'type') continue;
      // Every excerpt remains an exact substring; the model only selects its ID.
      const sentences = value.match(/[^\n.!?。]+[.!?。]?/g) ?? [];
      for (const sentence of sentences) {
        for (let start = 0; start < sentence.length; start += 180) {
          const text = sentence.slice(start, start + 180).trim();
          if (text.length < 2 || /%|퍼센트|백분위|합격\s*(확률|가능성|보장)/i.test(text)) continue;
          target.push({ id: `${owner}e${target.length + 1}`, owner, field, text });
        }
      }
    }
  };
  for (const spec of input.specs) collect(spec.id, spec.fields, specs);
  for (const job of input.jobs) collect(job.id, job.fields, jobs);
  const schema = structuredClone(RECOMMENDATION_SCHEMA) as any;
  const item = schema.properties.recommendations.items;
  item.properties.jobId = { type: 'string', enum: input.jobs.map(job => job.id) };
  item.properties.reasons.items = {
    type: 'object', additionalProperties: false,
    required: ['specEvidenceId', 'jobEvidenceId', 'explanation'],
    properties: {
      specEvidenceId: { type: 'string', enum: specs.map(item => item.id) },
      jobEvidenceId: { type: 'string', enum: jobs.map(item => item.id) },
      explanation: { type: 'string' },
    },
  };
  return { schema, specs, jobs, contents: {
    specs: specs.map(({ id, owner, field, text }) => ({ id, specId: owner, field, text })),
    jobs: input.jobs.map(job => ({ id: job.id,
      evidence: jobs.filter(item => item.owner === job.id).map(({ id, field, text }) => ({ id, field, text })),
      checks: job.comparison.checks.map(({ condition, required, status }) => ({ condition, required, status })),
    })),
  } };
}

export function resolveEvidence(raw: unknown, input: RecommendationInput,
  catalog: ReturnType<typeof evidenceRequest>): Recommendation[] {
  const root = raw as any;
  if (!root || Object.keys(root).join() !== 'recommendations' || !Array.isArray(root.recommendations) || root.recommendations.length > 3) {
    throw new Error('Invalid recommendation structure.');
  }
  const resolved = root.recommendations.map((item: any) => {
    if (!item || Object.keys(item).sort().join() !== 'cautions,jobId,reasons' || !Array.isArray(item.reasons)) {
      throw new Error('Invalid recommendation structure.');
    }
    return { jobId: item.jobId, cautions: item.cautions, reasons: item.reasons.map((reason: any) => {
      if (!reason || Object.keys(reason).sort().join() !== 'explanation,jobEvidenceId,specEvidenceId') {
        throw new Error('Invalid recommendation structure.');
      }
      const spec = catalog.specs.find(evidence => evidence.id === reason.specEvidenceId);
      const job = catalog.jobs.find(evidence => evidence.id === reason.jobEvidenceId && evidence.owner === item.jobId);
      if (!spec || !job) return null;
      return { specId: spec.owner, specField: spec.field, specQuote: spec.text,
        jobField: job.field, jobQuote: job.text, explanation: reason.explanation };
    }).filter(Boolean) };
  });
  const accepted = validateGroundedSubset({ recommendations: resolved }, input);
  if (root.recommendations.length && !accepted.length) throw new Error('Recommendation evidence does not exist.');
  return accepted;
}
