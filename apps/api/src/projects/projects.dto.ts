import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CrawlSettingsDto {
  @ApiPropertyOptional({ default: 500, minimum: 1, maximum: 10000 })
  @IsOptional() @IsInt() @Min(1) @Max(10000) maxPages = 500;
  @ApiPropertyOptional({ default: 8, minimum: 0, maximum: 30 })
  @IsOptional() @IsInt() @Min(0) @Max(30) maxDepth = 8;
  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean() obeyRobotsTxt = true;
  @ApiPropertyOptional({ default: 4, minimum: 1, maximum: 16 })
  @IsOptional() @IsInt() @Min(1) @Max(16) concurrency = 4;
  @ApiPropertyOptional({ default: 10000, minimum: 1000, maximum: 30000 })
  @IsOptional() @IsInt() @Min(1000) @Max(30000) timeoutMs = 10000;
}

export class CreateProjectDto {
  @ApiProperty() @IsUUID() workspaceId!: string;
  @ApiProperty({ example: 'Acme Website' }) @IsString() name!: string;
  @ApiProperty({ example: 'https://acme.com' }) @IsUrl({ require_protocol: true, protocols: ['http', 'https'] }) domain!: string;
  @ApiPropertyOptional({ type: CrawlSettingsDto })
  @IsOptional() @ValidateNested() @Type(() => CrawlSettingsDto) settings = new CrawlSettingsDto();
}
