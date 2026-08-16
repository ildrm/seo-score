import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@northstar/database';
import { DatabaseService } from '../database/database.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { QueueService } from './queue.service.js';

@Injectable()
export class CrawlsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly projects: ProjectsService,
    private readonly queue: QueueService,
  ) {}

  async create(userId: string, projectId: string) {
    const project = await this.projects.requireProject(userId, projectId);
    const crawl = await this.database.crawl.create({
      data: { projectId, status: 'PENDING', settings: project.crawlSettings as Prisma.InputJsonValue },
    });
    try {
      await this.queue.enqueue(crawl.id);
      return this.database.crawl.update({ where: { id: crawl.id }, data: { status: 'QUEUED', stage: 'DISCOVERING' } });
    } catch {
      await this.database.crawl.update({
        where: { id: crawl.id },
        data: { status: 'FAILED', errorCode: 'QUEUE_UNAVAILABLE', errorMessage: 'The crawl could not be queued.' },
      });
      throw new Error('The crawl queue is unavailable');
    }
  }

  async get(userId: string, crawlId: string) {
    const crawl = await this.database.crawl.findFirst({
      where: { id: crawlId, project: { workspace: { members: { some: { userId } } } } },
    });
    if (!crawl) throw new NotFoundException('Crawl not found');
    const denominator = Math.max(crawl.pagesDiscovered, 1);
    return { ...crawl, percent: crawl.status === 'COMPLETED' ? 100 : Math.min(99, Math.round((crawl.pagesCrawled / denominator) * 100)) };
  }

  async cancel(userId: string, crawlId: string) {
    await this.get(userId, crawlId);
    return this.database.crawl.update({ where: { id: crawlId }, data: { cancelRequestedAt: new Date() } });
  }
}
