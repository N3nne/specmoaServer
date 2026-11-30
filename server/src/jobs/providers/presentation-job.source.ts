import { PRESENTATION_JOBS } from '../datasets/presentation-jobs';
import { DEMO_NOTICE, JobFeedItem, JobSource } from '../job.types';

export class PresentationJobSource implements JobSource {
  readonly source = 'presentation';
  readonly synthetic = true;
  readonly notice = `${DEMO_NOTICE} 발표용 고정 데이터셋 40개이며 마감일은 설정하지 않았습니다.`;
  readonly datasetVersion = 'specmoa-presentation-v1';

  async load(_asOf: Date): Promise<JobFeedItem[]> {
    return PRESENTATION_JOBS.map(row => ({ ...row,
      keywords: [...row.keywords],
      requirements: row.requirements?.map(rule => ({ ...rule })) ?? null,
      postedAt: new Date(row.postedAt), opensAt: new Date(row.opensAt), closesAt: null,
    } as JobFeedItem));
  }
}
