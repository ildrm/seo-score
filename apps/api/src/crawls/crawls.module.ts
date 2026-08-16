import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { CrawlsController } from './crawls.controller.js';
import { CrawlsService } from './crawls.service.js';
import { QueueService } from './queue.service.js';

@Module({ imports: [AuthModule, ProjectsModule], controllers: [CrawlsController], providers: [CrawlsService, QueueService] })
export class CrawlsModule {}
