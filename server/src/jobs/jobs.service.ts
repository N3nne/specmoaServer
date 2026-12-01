import { ConflictException, Inject, Injectable, NotFoundException, Optional, ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSpecEntity } from '../specs/entities/user-spec.entity';
import { ListJobsDto } from './dto/list-jobs.dto';
import { JobPostingEntity } from './entities/job-posting.entity';
import { compareJob } from './job-match';
import { recommendJobs } from './job-recommendation';
import { RecommendJobsDto } from './dto/recommend-jobs.dto';
import { JOB_SOURCE, JobSort, JobSource, JobStatus, jobStatus } from './job.types';
import { PersonalJobAiService } from './personal-job-ai.service';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(JobPostingEntity) private readonly jobs: Repository<JobPostingEntity>,
    @InjectRepository(UserSpecEntity) private readonly specs: Repository<UserSpecEntity>,
    @Inject(JOB_SOURCE) private readonly source: JobSource,
    @Optional() private readonly ai?: PersonalJobAiService,
  ) {}

  async list(query: ListJobsDto) {
    const now = new Date();
    const builder = this.filtered(query, now);
    if (query.sort === JobSort.DEADLINE) builder.orderBy('job.closesAt', 'ASC', 'NULLS LAST');
    else builder.orderBy('job.postedAt', 'DESC');
    const [items, total] = await builder.addOrderBy('job.id', 'ASC').take(query.limit).skip(query.offset).getManyAndCount();
    return { ...this.metadata(), items: items.map(job => this.serialize(job, now)), total, limit: query.limit, offset: query.offset, asOf: now.toISOString() };
  }

  async facets(query: ListJobsDto) {
    const builder = this.filtered(query, new Date());
    const counts = async (key: 'occupation' | 'region' | 'employmentType' | 'educationLevel' | 'experienceLevel') => {
      const rows = await builder.clone().select(`job.${key}`, 'value').addSelect('COUNT(*)', 'count')
        .andWhere(`job.${key} IS NOT NULL`).groupBy(`job.${key}`).orderBy(`job.${key}`, 'ASC')
        .getRawMany<{ value: string; count: string }>();
      return rows.map(row => ({ value: row.value, count: Number(row.count) }));
    };
    return { ...this.metadata(), total: await builder.getCount(), occupations: await counts('occupation'), regions: await counts('region'),
      employmentTypes: await counts('employmentType'), educationLevels: await counts('educationLevel'), experienceLevels: await counts('experienceLevel') };
  }

  async detail(id: string) {
    return this.serialize(await this.find(id), new Date());
  }

  async demoDetail(externalId: string) {
    if (this.source.source !== 'demo' || !/^specmoa-demo-v1-\d{3}$/.test(externalId)) {
      throw new NotFoundException('가상 채용공고를 찾을 수 없습니다.');
    }
    const job = await this.jobs.findOneBy({ source: 'demo', externalId, synthetic: true });
    if (!job) throw new NotFoundException('가상 채용공고를 찾을 수 없습니다.');
    return this.serialize(job, new Date());
  }

  async match(userId: string, id: string) {
    const job = await this.find(id);
    const specs = await this.specs.findBy({ userId });
    const now = new Date();
    return { job: this.serialize(job, now), comparison: compareJob(job, specs, now) };
  }

  async recommendations(userId: string, query: RecommendJobsDto) {
    const now = new Date();
    const filters = Object.assign(new ListJobsDto(), { q: query.q, occupation: query.occupation });
    const jobs = await this.filtered(filters, now).getMany();
    const specs = await this.specs.findBy({ userId });
    const result = recommendJobs(jobs, specs, now, query.limit, query.offset);
    const byId = new Map(jobs.map(job => [job.id, job]));
    return { ...this.metadata(), ...result, items: result.items.map(item => ({
      ...item, job: this.serialize(byId.get(item.jobId)!, now),
    })) };
  }

  aiAvailability() {
    return this.ai?.availability() ?? { enabled: false, mode: 'personal',
      profileLabel: '내 스펙 기반 Gemini 추천', profileSummary: '발표용 AI 추천이 비활성화되어 있습니다.' };
  }

  async aiRecommendations(userId: string) {
    if (!this.ai || this.source.source !== 'presentation') throw new ServiceUnavailableException('발표용 AI 추천 서비스가 준비되지 않았습니다.');
    const now = new Date();
    const jobs = await this.filtered(new ListJobsDto(), now).getMany();
    const specs = await this.specs.findBy({ userId });
    const result = await this.ai.recommend(userId, specs, jobs, now);
    const fingerprint = (items: { id: string; updatedAt: Date }[]) => createHash('sha256')
      .update(JSON.stringify([...items].sort((a, b) => a.id.localeCompare(b.id))
        .map(item => Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))))).digest('hex');
    const currentSpecs = await this.specs.findBy({ userId });
    const currentJobs = await this.filtered(new ListJobsDto(), new Date()).getMany();
    if (fingerprint(specs) !== fingerprint(currentSpecs) || fingerprint(jobs) !== fingerprint(currentJobs)) {
      throw new ConflictException('분석 중 스펙이나 공고가 변경됐습니다. 다시 요청해주세요.');
    }
    const byId = new Map(jobs.map(job => [job.id, job]));
    return { ...this.metadata(), ...result, generatedAt: result.generatedAt ?? now.toISOString(),
      notice: result.notice ?? '분석할 스펙 또는 공고가 없습니다.', candidateCount: jobs.length,
      recommendations: result.recommendations.map(item => ({
      ...item, job: this.serialize(byId.get(item.jobId)!, now),
      comparison: compareJob(byId.get(item.jobId)!, specs, now),
    })) };
  }

  private async find(id: string) {
    const job = await this.jobs.findOneBy({ id, source: this.source.source });
    if (!job) throw new NotFoundException('채용공고를 찾을 수 없습니다.');
    return job;
  }

  private filtered(query: ListJobsDto, now: Date) {
    const builder = this.jobs.createQueryBuilder('job').where('job.source = :source', { source: this.source.source });
    if (query.q) {
      const q = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`;
      builder.andWhere('(job.title ILIKE :q OR job.companyName ILIKE :q OR job.keywords::text ILIKE :q)', { q });
    }
    for (const field of ['occupation', 'region', 'employmentType', 'educationLevel', 'experienceLevel'] as const) {
      if (query[field]) builder.andWhere(`job.${field} = :${field}`, { [field]: query[field] });
    }
    if (query.status === JobStatus.OPEN) builder.andWhere('job.active = true AND job.opensAt <= :now AND (job.closesAt IS NULL OR job.closesAt > :now)', { now });
    else if (query.status === JobStatus.UPCOMING) builder.andWhere('job.active = true AND job.opensAt > :now AND (job.closesAt IS NULL OR job.closesAt > :now)', { now });
    else if (query.status === JobStatus.CLOSED) builder.andWhere('(job.active = false OR job.closesAt <= :now)', { now });
    return builder;
  }

  private metadata() {
    return { source: this.source.source, synthetic: this.source.synthetic, notice: this.source.notice };
  }

  private serialize(job: JobPostingEntity, now: Date) {
    return {
      id: job.id, source: job.source, externalId: job.externalId, synthetic: job.synthetic, notice: job.notice,
      datasetVersion: job.datasetVersion, companyName: job.companyName, title: job.title, occupation: job.occupation,
      region: job.region, employmentType: job.employmentType, educationLevel: job.educationLevel,
      experienceLevel: job.experienceLevel, minExperienceMonths: job.minExperienceMonths, salaryText: job.salaryText,
      keywords: job.keywords, postedAt: job.postedAt, opensAt: job.opensAt, closesAt: job.closesAt,
      status: jobStatus(job, now), sourceUrl: job.synthetic ? null : job.sourceUrl,
      canApply: !job.synthetic && job.sourceUrl !== null && jobStatus(job, now) === JobStatus.OPEN,
      description: job.description, requirements: job.requirements,
      requirementsOrigin: job.requirements === null ? 'unavailable' : job.synthetic ? 'synthetic' : 'provider',
      fetchedAt: job.fetchedAt,
    };
  }
}
