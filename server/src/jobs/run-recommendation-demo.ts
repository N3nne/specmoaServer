import { JobPostingEntity } from './entities/job-posting.entity';
import { recommendJobs } from './job-recommendation';
import { DemoJobSource } from './providers/demo-job.source';
import { SpecType } from '../specs/spec-types';

async function main() {
  const now = new Date();
  const jobs = (await new DemoJobSource().load(now))
    .map(item => Object.assign(new JobPostingEntity(), item, { id: item.externalId }));
  const profiles = {
    backend: ['TypeScript', 'NestJS', 'PostgreSQL'],
    mobile: ['Flutter', 'Dart', 'Git'],
    data: ['Python', 'SQL', '통계'],
  };
  const results = Object.entries(profiles).map(([profile, skills]) => ({
    profile,
    ...recommendJobs(jobs, [{ id: `fictional-${profile}`, type: SpecType.PROJECT,
      data: { name: `가상 ${profile} 프로젝트`, skills } }], now),
  }));
  console.log(JSON.stringify({ synthetic: true, databaseUsed: false, externalAiUsed: false,
    notice: '발표용 가상 프로필과 실행일 기준 가상 공고 40개. 실제 사용자 데이터가 아닙니다.', results }, null, 2));
}

main().catch(() => { console.error('Recommendation demo failed.'); process.exitCode = 1; });
