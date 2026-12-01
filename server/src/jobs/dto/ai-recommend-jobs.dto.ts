import { Equals, IsBoolean } from 'class-validator';

export class AiRecommendJobsDto {
  @IsBoolean() @Equals(true) allowExternalProcessing: boolean;
}
export class AiRecommendQueryDto {}
