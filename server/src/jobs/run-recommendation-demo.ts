import { JobPostingEntity } from './entities/job-posting.entity';
import { recommendJobs } from './job-recommendation';
import { PresentationJobSource } from './providers/presentation-job.source';
import { SpecType } from '../specs/spec-types';
import { normalizeSpecData } from '../specs/spec-field-policy';
import { readFile, stat } from 'node:fs/promises';

async function main() {
  const now = new Date();
  const jobs = (await new PresentationJobSource().load(now))
    .map(item => Object.assign(new JobPostingEntity(), item, { id: item.externalId }));
  const profiles = {
    backend: ['TypeScript', 'NestJS', 'PostgreSQL'],
    mobile: ['Flutter', 'Dart', 'Git'],
    data: ['Python', 'SQL', '통계'],
  };
  const path = process.argv[2];
  if (path) {
    if ((await stat(path)).size > 256000) throw new Error('Input too large');
    const input: unknown = JSON.parse(await readFile(path, 'utf8'));
    if (!Array.isArray(input) || input.length > 100) throw new Error('Expected spec array');
    const specs = input.map((row, index) => {
      if (!row || !Object.values(SpecType).includes(row.type) || !row.data || Array.isArray(row.data) || typeof row.data !== 'object') throw new Error('Invalid spec');
      return { id: `input-${index + 1}`, type: row.type as SpecType, data: normalizeSpecData(row.type, row.data) };
    });
    console.log(JSON.stringify({ syntheticJobs: true, databaseUsed: false, externalAiUsed: false,
      ...recommendJobs(jobs, specs, now) }, null, 2));
    return;
  }
  const results = Object.entries(profiles).map(([profile, skills]) => ({
    profile,
    ...recommendJobs(jobs, [{ id: `fictional-${profile}`, type: SpecType.PROJECT,
      data: { name: `가상 ${profile} 프로젝트`, skills } }], now),
  }));
  console.log(JSON.stringify({ synthetic: true, databaseUsed: false, externalAiUsed: false,
    notice: '가상 프로필은 실행 예시일 뿐입니다. JSON 파일을 인자로 전달하면 임의 입력을 평가합니다. 고정 가상 공고 40개를 사용합니다.', results }, null, 2));
}

main().catch(() => { console.error('Recommendation demo failed.'); process.exitCode = 1; });
