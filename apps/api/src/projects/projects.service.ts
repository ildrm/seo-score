import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { assertPublicHttpUrl, normalizeOrigin } from '@northstar/seo-engine';
import type { Prisma } from '@northstar/database';
import { DatabaseService } from '../database/database.service.js';
import type { CreateProjectDto } from './projects.dto.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly database: DatabaseService) {}

  async list(userId: string) {
    return this.database.project.findMany({
      where: { archivedAt: null, workspace: { members: { some: { userId } } } },
      orderBy: { updatedAt: 'desc' },
      include: { crawls: { take: 1, orderBy: { createdAt: 'desc' } } },
    });
  }

  async create(userId: string, dto: CreateProjectDto) {
    await this.requireWorkspaceRole(userId, dto.workspaceId, ['OWNER', 'ADMIN', 'MEMBER']);
    assertPublicHttpUrl(dto.domain);
    const normalizedDomain = normalizeOrigin(dto.domain);
    const duplicate = await this.database.project.findUnique({
      where: { workspaceId_normalizedDomain: { workspaceId: dto.workspaceId, normalizedDomain } },
    });
    if (duplicate) throw new ConflictException('This website already exists in the workspace');
    return this.database.project.create({
      data: {
        workspaceId: dto.workspaceId,
        name: dto.name.trim(),
        domain: dto.domain,
        normalizedDomain,
        crawlSettings: {
          maxPages: dto.settings.maxPages,
          maxDepth: dto.settings.maxDepth,
          obeyRobotsTxt: dto.settings.obeyRobotsTxt,
          concurrency: dto.settings.concurrency,
          timeoutMs: dto.settings.timeoutMs,
        } satisfies Prisma.InputJsonObject,
      },
    });
  }

  async requireProject(userId: string, projectId: string) {
    const project = await this.database.project.findFirst({
      where: { id: projectId, archivedAt: null, workspace: { members: { some: { userId } } } },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  private async requireWorkspaceRole(userId: string, workspaceId: string, roles: string[]) {
    const membership = await this.database.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!membership || !roles.includes(membership.role)) throw new ForbiddenException('Insufficient workspace access');
  }
}
