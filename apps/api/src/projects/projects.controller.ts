import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard.js';
import { CurrentUserId } from '../auth/current-user.decorator.js';
import { CreateProjectDto } from './projects.dto.js';
import { ProjectsService } from './projects.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List projects visible to the current user' })
  async list(@CurrentUserId() userId: string) {
    return { data: await this.projects.list(userId) };
  }

  @Post()
  @ApiOperation({ summary: 'Create a workspace-scoped website project' })
  async create(@CurrentUserId() userId: string, @Body() dto: CreateProjectDto) {
    return { data: await this.projects.create(userId, dto) };
  }
}
