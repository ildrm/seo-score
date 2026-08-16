import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard.js';
import { CurrentUserId } from '../auth/current-user.decorator.js';
import { CrawlsService } from './crawls.service.js';

@ApiTags('crawls')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class CrawlsController {
  constructor(private readonly crawls: CrawlsService) {}

  @Post('projects/:projectId/crawls')
  @ApiOperation({ summary: 'Create and queue an asynchronous SEO crawl' })
  async create(@CurrentUserId() userId: string, @Param('projectId') projectId: string) {
    return { data: await this.crawls.create(userId, projectId) };
  }

  @Get('crawls/:crawlId')
  @ApiOperation({ summary: 'Get crawl status and durable progress' })
  async get(@CurrentUserId() userId: string, @Param('crawlId') crawlId: string) {
    return { data: await this.crawls.get(userId, crawlId) };
  }

  @Post('crawls/:crawlId/cancel')
  @ApiOperation({ summary: 'Request cooperative crawl cancellation' })
  async cancel(@CurrentUserId() userId: string, @Param('crawlId') crawlId: string) {
    return { data: await this.crawls.cancel(userId, crawlId) };
  }
}
