import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { AuthContext } from '../auth/auth.types';
import { DRIZZLE } from '../common/config';
import { isUniqueViolation } from '../common/db-errors';
import type { DrizzleDB } from '../db/db.types';
import { invitations, memberships, organizations, sessions } from '../db/schema';
import { PermissionsService } from '../permissions/permissions.service';
import type { CreateOrganizationDto, UpdateOrganizationDto } from './organizations.schemas';

const orgColumns = { id: organizations.id, name: organizations.name, slug: organizations.slug };

@Injectable()
export class OrganizationsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly permissions: PermissionsService,
  ) {}

  /** Creates the org and makes the caller its owner, atomically. */
  async create(auth: AuthContext, dto: CreateOrganizationDto) {
    const ownerRoleId = await this.permissions.getSystemRoleId('owner');
    try {
      return await this.db.transaction(async (tx) => {
        const [org] = await tx
          .insert(organizations)
          .values({ name: dto.name, slug: dto.slug, createdBy: auth.userId })
          .returning(orgColumns);
        await tx
          .insert(memberships)
          .values({ userId: auth.userId, organizationId: org.id, roleId: ownerRoleId });
        return org;
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('This slug is already taken');
      throw err;
    }
  }

  async update(orgId: string, dto: UpdateOrganizationDto) {
    try {
      const [org] = await this.db
        .update(organizations)
        .set({ ...dto, updatedAt: new Date() })
        .where(and(eq(organizations.id, orgId), isNull(organizations.deletedAt)))
        .returning(orgColumns);
      if (!org) throw new NotFoundException('Organization not found');
      return org;
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('This slug is already taken');
      throw err;
    }
  }

  /** Soft delete. The slug is renamed so it can be reused. */
  async remove(orgId: string): Promise<void> {
    const now = new Date();
    const suffix = Date.now().toString(36);

    await this.db.transaction(async (tx) => {
      const deleted = await tx
        .update(organizations)
        .set({
          deletedAt: now,
          updatedAt: now,
          slug: sql`${organizations.slug} || '-deleted-' || ${suffix}`,
        })
        .where(and(eq(organizations.id, orgId), isNull(organizations.deletedAt)))
        .returning({ id: organizations.id });
      if (deleted.length === 0) throw new NotFoundException('Organization not found');

      await tx
        .update(sessions)
        .set({ activeOrganizationId: null })
        .where(eq(sessions.activeOrganizationId, orgId));
      await tx
        .update(invitations)
        .set({ revokedAt: now })
        .where(
          and(
            eq(invitations.organizationId, orgId),
            isNull(invitations.acceptedAt),
            isNull(invitations.revokedAt),
          ),
        );
    });
  }
}