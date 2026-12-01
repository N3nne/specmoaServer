import { Body, Controller, Get, Header, Headers, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { getUserIdFromHeaders } from '../common/request-user';
import { ListJobsDto } from './dto/list-jobs.dto';
import { JobsService } from './jobs.service';
import { RecommendJobsDto } from './dto/recommend-jobs.dto';
import { AiRecommendJobsDto, AiRecommendQueryDto } from './dto/ai-recommend-jobs.dto';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Get()
  list(@Query() query: ListJobsDto) { return this.jobs.list(query); }

  @Get('facets')
  facets(@Query() query: ListJobsDto) { return this.jobs.facets(query); }

  @Get('ai-status')
  @Header('Cache-Control', 'no-store')
  aiStatus(@Headers() headers: Record<string, unknown>) {
    getUserIdFromHeaders(headers);
    return this.jobs.aiAvailability();
  }

  @Post('ai-recommendations')
  @Header('Cache-Control', 'no-store')
  aiRecommendations(@Headers() headers: Record<string, unknown>, @Body() _body: AiRecommendJobsDto,
    @Query() _query: AiRecommendQueryDto) {
    return this.jobs.aiRecommendations(getUserIdFromHeaders(headers));
  }

  @Get('recommendations')
  @Header('Cache-Control', 'no-store')
  recommendations(@Headers() headers: Record<string, unknown>, @Query() query: RecommendJobsDto) {
    return this.jobs.recommendations(getUserIdFromHeaders(headers), query);
  }

  @Get(':id/match')
  match(@Headers() headers: Record<string, unknown>, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.match(getUserIdFromHeaders(headers), id);
  }

  @Get('demo/:externalId')
  demoDetail(@Param('externalId') externalId: string) { return this.jobs.demoDetail(externalId); }

  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) { return this.jobs.detail(id); }
}
