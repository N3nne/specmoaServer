import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class RecommendJobsDto {
  @IsOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(60) occupation?: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(20) limit = 5;
  @Type(() => Number) @IsInt() @Min(0) @Max(100000) offset = 0;
}
