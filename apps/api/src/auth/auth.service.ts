import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import { DatabaseService } from '../database/database.service.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly database: DatabaseService, private readonly jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.database.user.findUnique({ where: { email }, select: { id: true } })) {
      throw new ConflictException('An account already exists for this email');
    }
    const slugBase = dto.workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workspace';
    const passwordHash = await hash(dto.password);
    const user = await this.database.$transaction(async (transaction) => {
      const created = await transaction.user.create({ data: { email, name: dto.name.trim(), passwordHash } });
      const workspace = await transaction.workspace.create({
        data: { name: dto.workspaceName.trim(), slug: `${slugBase}-${created.id.slice(-6)}` },
      });
      await transaction.workspaceMember.create({
        data: { userId: created.id, workspaceId: workspace.id, role: 'OWNER' },
      });
      return created;
    });
    return this.createSession(user.id, user.email, user.name);
  }

  async login(dto: LoginDto) {
    const user = await this.database.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    if (!user?.passwordHash || !(await verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.createSession(user.id, user.email, user.name);
  }

  private async createSession(id: string, email: string, name: string | null) {
    return { accessToken: await this.jwt.signAsync({ sub: id }), user: { id, email, name } };
  }
}
