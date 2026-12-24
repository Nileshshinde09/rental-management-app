import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq, isNull, or } from 'drizzle-orm';
import type { AuthContext } from '../auth/auth.types';
import { DRIZZLE } from '../common/config';
import type { DrizzleDB } from '../db/db.types';
import { memberships, roles, sessions, users } from '../db/schema';
import { PermissionsService } from '../permissions/permissions.service';

@Injectable()
export class MembershipsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly permissions: PermissionsService,
  ) {}

  list(orgId: string) {
    return this.query(orgId);
  }

  async updateRole(
    auth: AuthContext,
    orgId: string,
    memberId: string,
    roleId: string,
  ) {
    const { actor } = await this.authorize(
      auth,
      orgId,
      memberId,
      'change the role of',
    );

    const [role] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.id, roleId),
          or(isNull(roles.organizationId), eq(roles.organizationId, orgId)),
        ),
      )
      .limit(1);
    if (!role) throw new NotFoundException('Role not found');
    this.permissions.assertCovers(
      actor,
      await this.permissions.getRolePermissionKeys(roleId),
    );

    await this.db
      .update(memberships)
      .set({ roleId })
      .where(eq(memberships.id, memberId));
    return (await this.query(orgId, memberId))[0];
  }

  async setStatus(
    auth: AuthContext,
    orgId: string,
    memberId: string,
    status: 'active' | 'suspended',
  ) {
    const { target } = await this.authorize(auth, orgId, memberId, 'suspend');
    await this.db
      .update(memberships)
      .set({ status })
      .where(eq(memberships.id, memberId));
    if (status === 'suspended') await this.detachSessions(target.userId, orgId);
    return (await this.query(orgId, memberId))[0];
  }

  async remove(
    auth: AuthContext,
    orgId: string,
    memberId: string,
  ): Promise<void> {
    const { target } = await this.authorize(auth, orgId, memberId, 'remove');
    await this.db.delete(memberships).where(eq(memberships.id, memberId));
    await this.detachSessions(target.userId, orgId);
  }

  // ---------- helpers ----------

  /**
   * Rules for touching another member:
   * - not yourself (prevents locking yourself out)
   * - not someone whose role has permissions you don't hold (admins can't touch owners)
   * Together these also guarantee an organization always keeps at least one owner.
   */
  private async authorize(
    auth: AuthContext,
    orgId: string,
    memberId: string,
    action: string,
  ) {
    const [target] = await this.db
      .select({
        id: memberships.id,
        userId: memberships.userId,
        roleId: memberships.roleId,
      })
      .from(memberships)
      .where(
        and(
          eq(memberships.id, memberId),
          eq(memberships.organizationId, orgId),
        ),
      )
      .limit(1);
    if (!target) throw new NotFoundException('Member not found');
    if (target.userId === auth.userId)
      throw new ForbiddenException(`You cannot ${action} yourself`);

    const actor = await this.permissions.requireUserPermissions(
      auth.userId,
      orgId,
    );
    this.permissions.assertCovers(
      actor,
      await this.permissions.getRolePermissionKeys(target.roleId),
      `You cannot ${action} a member with more permissions than you`,
    );
    return { target, actor };
  }

  /** Clears the org from the user's sessions so their UI doesn't point at an org they lost. */
  private detachSessions(userId: string, orgId: string) {
    return this.db
      .update(sessions)
      .set({ activeOrganizationId: null })
      .where(
        and(
          eq(sessions.userId, userId),
          eq(sessions.activeOrganizationId, orgId),
        ),
      );
  }

  private query(orgId: string, memberId?: string) {
    return this.db
      .select({
        id: memberships.id,
        userId: memberships.userId,
        name: users.name,
        email: users.email,
        roleId: roles.id,
        roleName: roles.name,
        status: memberships.status,
        joinedAt: memberships.joinedAt,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .innerJoin(roles, eq(roles.id, memberships.roleId))
      .where(
        and(
          eq(memberships.organizationId, orgId),
          memberId ? eq(memberships.id, memberId) : undefined,
        ),
      )
      .orderBy(memberships.joinedAt);
  }
}
