import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DRIZZLE } from '../common/config';
import type { DrizzleDB } from '../db/db.types';
import { memberships, organizations, permissions, rolePermissions, roles } from '../db/schema';
import { PERMISSION_CATALOG, SYSTEM_ROLES } from './permissions.constants';

@Injectable()
export class PermissionsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async onApplicationBootstrap() {
    await this.seed();
  }

  /** Idempotent: safe on every boot and with several instances starting at once. */
  async seed() {
    await this.db
      .insert(permissions)
      .values(PERMISSION_CATALOG.map((p) => ({ key: p.key, description: p.description })))
      .onConflictDoNothing();

    const all = await this.db.select({ id: permissions.id, key: permissions.key }).from(permissions);
    const idByKey = new Map(all.map((p) => [p.key, p.id]));

    for (const def of SYSTEM_ROLES) {
      await this.db
        .insert(roles)
        .values({ organizationId: null, name: def.name, description: def.description, isSystem: true })
        .onConflictDoNothing();

      const roleId = await this.getSystemRoleId(def.name);
      const keys = def.permissions === 'all' ? PERMISSION_CATALOG.map((p) => p.key) : def.permissions;
      const rows = keys.flatMap((k) => {
        const permissionId = idByKey.get(k);
        return permissionId ? [{ roleId, permissionId }] : [];
      });
      if (rows.length > 0) await this.db.insert(rolePermissions).values(rows).onConflictDoNothing();
    }
    this.logger.log('Permissions and system roles are in sync');
  }

  list() {
    return this.db
      .select({ id: permissions.id, key: permissions.key, description: permissions.description })
      .from(permissions)
      .orderBy(permissions.key);
  }

  async getSystemRoleId(name: string): Promise<string> {
    const [role] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(and(isNull(roles.organizationId), eq(roles.name, name)))
      .limit(1);
    if (!role) throw new InternalServerErrorException(`System role "${name}" is missing`);
    return role.id;
  }

  /** null = not an active member of this (non-deleted) organization. */
  async getUserPermissions(userId: string, organizationId: string): Promise<Set<string> | null> {
    const rows = await this.db
      .select({ key: permissions.key })
      .from(memberships)
      .innerJoin(
        organizations,
        and(eq(organizations.id, memberships.organizationId), isNull(organizations.deletedAt)),
      )
      .leftJoin(rolePermissions, eq(rolePermissions.roleId, memberships.roleId))
      .leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(
        and(
          eq(memberships.userId, userId),
          eq(memberships.organizationId, organizationId),
          eq(memberships.status, 'active'),
        ),
      );
    if (rows.length === 0) return null;
    return new Set(rows.flatMap((r) => (r.key ? [r.key] : [])));
  }

  async requireUserPermissions(userId: string, organizationId: string): Promise<Set<string>> {
    const granted = await this.getUserPermissions(userId, organizationId);
    if (!granted) throw new ForbiddenException('You are not an active member of this organization');
    return granted;
  }

  async getRolePermissionKeys(roleId: string): Promise<Set<string>> {
    const rows = await this.db
      .select({ key: permissions.key })
      .from(rolePermissions)
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(eq(rolePermissions.roleId, roleId));
    return new Set(rows.map((r) => r.key));
  }

  /**
   * Privilege-escalation guard: you can only grant, assign or touch things that
   * need permissions you hold yourself.
   */
  assertCovers(
    actor: ReadonlySet<string>,
    keys: Iterable<string>,
    message = 'You cannot grant permissions you do not have',
  ) {
    for (const key of keys) {
      if (!actor.has(key)) throw new ForbiddenException(message);
    }
  }
}