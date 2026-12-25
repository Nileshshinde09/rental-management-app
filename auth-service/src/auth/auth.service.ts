import {
  ForbiddenException,
  Inject,
  Injectable,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { AuthStrategy, DRIZZLE, envSchema } from '../common/config';
import type { DrizzleDB } from '../db/db.types';
import { memberships, organizations, roles } from '../db/schema';
import { SessionsService } from '../sessions/sessions.service';
import type { CreateUserDto } from '../users/dto/user.schemas';
import { hashPassword, verifyPassword } from '../users/password.util';
import { UsersService } from '../users/users.service';
import type { AuthContext } from './auth.types';
import type { LoginDto } from './dto/auth.schemas';
import { EmailVerificationService } from 'src/email-verification/email-verification.service';

@Injectable()
export class AuthService {
  // Used to burn the same time when the email doesn't exist, so response time
  // doesn't reveal which emails are registered
  private readonly dummyHash = hashPassword(randomBytes(16).toString('hex'));

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly verification: EmailVerificationService,
  ) {}

  register(dto: CreateUserDto) {
    return this.users.create(dto);
  }

  async login(dto: LoginDto, meta: { ipAddress?: string; userAgent?: string }) {
    switch (dto.strategy) {
      case AuthStrategy.CREDENTIALS: {
        const user = await this.users.findForAuth(dto.email);
        const valid = user
          ? await verifyPassword(dto.password, user.passwordHash as string)
          : await verifyPassword(dto.password, await this.dummyHash).then(
              () => false,
            );

        if (!user || !valid || !user.isActive) {
          throw new UnauthorizedException('Invalid email or password');
        }

        const orgs = await this.listMemberships(user.id);
        const { token, expiresAt } = await this.sessions.create({
          userId: user.id,
          activeOrganizationId:
            orgs.length === 1 ? orgs[0].organizationId : null,
          ...meta,
        });

        void this.sessions.purgeStale().catch(() => undefined);

        return {
          token,
          tokenType: 'Bearer' as const,
          expiresAt,
          user: await this.users.findOne(user.id),
          organizations: orgs,
        };
      }

      case AuthStrategy.GOOGLE:
        throw new NotImplementedException(
          'Google login is not implemented yet',
        );

      case AuthStrategy.META:
        throw new NotImplementedException('Meta login is not implemented yet');

      default: {
        const _exhaustive: never = dto.strategy;
        throw new Error(`Unhandled auth strategy: ${String(_exhaustive)}`);
      }
    }
  }

  async logout(auth: AuthContext): Promise<void> {
    await this.sessions.revoke(auth.sessionId);
  }

  /** Logs out everywhere, including the current session. */
  async logoutAll(auth: AuthContext): Promise<void> {
    await this.sessions.revokeAllForUser(auth.userId);
  }

  async me(auth: AuthContext) {
    return {
      user: await this.users.findOne(auth.userId),
      activeOrganizationId: auth.activeOrganizationId,
      organizations: await this.listMemberships(auth.userId),
    };
  }

  async switchOrganization(auth: AuthContext, organizationId: string) {
    const [membership] = await this.db
      .select({ id: memberships.id })
      .from(memberships)
      .innerJoin(
        organizations,
        eq(organizations.id, memberships.organizationId),
      )
      .where(
        and(
          eq(memberships.userId, auth.userId),
          eq(memberships.organizationId, organizationId),
          eq(memberships.status, 'active'),
          isNull(organizations.deletedAt),
        ),
      )
      .limit(1);

    if (!membership) {
      throw new ForbiddenException(
        'You are not an active member of this organization',
      );
    }

    await this.sessions.setActiveOrganization(auth.sessionId, organizationId);
    return { activeOrganizationId: organizationId };
  }
  async startSession(
    userId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const orgs = await this.listMemberships(userId);
    const { token, expiresAt } = await this.sessions.create({
      userId,
      activeOrganizationId: orgs.length === 1 ? orgs[0].organizationId : null,
      ...meta,
    });
    return {
      token,
      tokenType: 'Bearer' as const,
      expiresAt,
      user: await this.users.findOne(userId),
      organizations: orgs,
    };
  }
  // Move this into a MembershipsService once that module exists
  private listMemberships(userId: string) {
    return this.db
      .select({
        organizationId: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        role: roles.name,
      })
      .from(memberships)
      .innerJoin(
        organizations,
        eq(organizations.id, memberships.organizationId),
      )
      .innerJoin(roles, eq(roles.id, memberships.roleId))
      .where(
        and(
          eq(memberships.userId, userId),
          eq(memberships.status, 'active'),
          isNull(organizations.deletedAt),
        ),
      );
  }
}
