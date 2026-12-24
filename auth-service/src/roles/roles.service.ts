import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, count, desc, eq, gt, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import type { AuthContext } from '../auth/auth.types';
import { DRIZZLE } from '../common/config';
import { isForeignKeyViolation, isUniqueViolation } from '../common/db-errors';
import type { DrizzleDB } from '../db/db.types';
import { invitations, memberships, permissions, rolePermissions, roles } from '../db/schema';
import { PermissionsService } from '../permissions/permissions.service';
import type { CreateRoleDto, UpdateRoleDto } from './roles.schemas';

export interface RoleView {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  memberCount: number;
}

@Injectable()
export class RolesService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly permissions: PermissionsService,
  ) {}

  list(orgId: string) {
    return this.findMany(orgId);
  }

  async create(auth: AuthContext, orgId: string, dto: CreateRoleDto): Promise<RoleView> {
    const actor = await this.permissions.requireUserPermissions(auth.userId, orgId);
    const permissionIds = await this.resolveKeys(dto.permissionKeys);
    this.permissions.assertCovers(actor, permissionIds.keys());
    await this.assertNameFree(orgId, dto.name);

    try {
      const roleId = await this.db.transaction(async (tx) => {
        const [role] = await tx
          .insert(roles)
          .values({ organizationId: orgId, name: dto.name, description: dto.description ?? null })
          .returning({ id: roles.id });
        if (permissionIds.size > 0) {
          await tx
            .insert(rolePermissions)
            .values([...permissionIds.values()].map((permissionId) => ({ roleId: role.id, permissionId })));
        }
        return role.id;
      });
      return (await this.findMany(orgId, roleId))[0];
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('A role with this name already exists');
      throw err;
    }
  }

  async update(auth: AuthContext, orgId: string, roleId: string, dto: UpdateRoleDto): Promise<RoleView> {
    const role = await this.findVisibleRole(orgId, roleId);
    if (role.isSystem) throw new ForbiddenException('System roles cannot be modified');

    const actor = await this.permissions.requireUserPermissions(auth.userId, orgId);
    // You can't edit a role that is more powerful than you are
    this.permissions.assertCovers(
      actor,
      await this.permissions.getRolePermissionKeys(roleId),
      'You cannot modify a role with permissions you do not have',
    );

    const newIds = dto.permissionKeys ? await this.resolveKeys(dto.permissionKeys) : null;
    if (newIds) this.permissions.assertCovers(actor, newIds.keys());
    if (dto.name && dto.name.toLowerCase() !== role.name.toLowerCase()) {
      await this.assertNameFree(orgId, dto.name, roleId);
    }

    try {
      await this.db.transaction(async (tx) => {
        const fields: { name?: string; description?: string } = {};
        if (dto.name !== undefined) fields.name = dto.name;
        if (dto.description !== undefined) fields.description = dto.description;
        if (Object.keys(fields).length > 0) {
          await tx.update(roles).set(fields).where(eq(roles.id, roleId));
        }
        if (newIds) {
          await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
          if (newIds.size > 0) {
            await tx
              .insert(rolePermissions)
              .values([...newIds.values()].map((permissionId) => ({ roleId, permissionId })));
          }
        }
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('A role with this name already exists');
      throw err;
    }
    return (await this.findMany(orgId, roleId))[0];
  }

  async remove(orgId: string, roleId: string): Promise<void> {
    const role = await this.findVisibleRole(orgId, roleId);
    if (role.isSystem) throw new ForbiddenException('System roles cannot be deleted');

    const [{ members }] = await this.db
      .select({ members: count() })
      .from(memberships)
      .where(eq(memberships.roleId, roleId));
    if (members > 0) throw new ConflictException('Reassign the members of this role first');

    const [{ pending }] = await this.db
      .select({ pending: count() })
      .from(invitations)
      .where(
        and(
          eq(invitations.roleId, roleId),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, new Date()),
        ),
      );
    if (pending > 0) throw new ConflictException('Revoke the pending invitations for this role first');

    try {
      await this.db.transaction(async (tx) => {
        await tx.delete(invitations).where(eq(invitations.roleId, roleId)); // historical rows only
        await tx.delete(roles).where(eq(roles.id, roleId));
      });
    } catch (err) {
      if (isForeignKeyViolation(err)) throw new ConflictException('This role is still in use');
      throw err;
    }
  }

  // ---------- helpers ----------

  private async findVisibleRole(orgId: string, roleId: string) {
    const [role] = await this.db
      .select({ id: roles.id, name: roles.name, isSystem: roles.isSystem })
      .from(roles)
      .where(and(eq(roles.id, roleId), or(isNull(roles.organizationId), eq(roles.organizationId, orgId))))
      .limit(1);
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  /** key -> permission id; rejects unknown keys. */
  private async resolveKeys(keys: string[]): Promise<Map<string, string>> {
    const unique = [...new Set(keys)];
    if (unique.length === 0) return new Map();
    const rows = await this.db
      .select({ id: permissions.id, key: permissions.key })
      .from(permissions)
      .where(inArray(permissions.key, unique));
    const found = new Map(rows.map((r) => [r.key, r.id]));
    const unknown = unique.filter((k) => !found.has(k));
    if (unknown.length > 0) throw new BadRequestException(`Unknown permissions: ${unknown.join(', ')}`);
    return found;
  }

  private async assertNameFree(orgId: string, name: string, exceptRoleId?: string) {
    const [clash] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          or(isNull(roles.organizationId), eq(roles.organizationId, orgId)),
          sql`lower(${roles.name}) = ${name.toLowerCase()}`,
          exceptRoleId ? ne(roles.id, exceptRoleId) : undefined,
        ),
      )
      .limit(1);
    if (clash) throw new ConflictException('A role with this name already exists');
  }

  private async findMany(orgId: string, roleId?: string): Promise<RoleView[]> {
    const rows = await this.db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        isSystem: roles.isSystem,
      })
      .from(roles)
      .where(
        and(
          or(isNull(roles.organizationId), eq(roles.organizationId, orgId)),
          roleId ? eq(roles.id, roleId) : undefined,
        ),
      )
      .orderBy(desc(roles.isSystem), roles.name);
    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const [perms, counts] = await Promise.all([
      this.db
        .select({ roleId: rolePermissions.roleId, key: permissions.key })
        .from(rolePermissions)
        .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
        .where(inArray(rolePermissions.roleId, ids)),
      this.db
        .select({ roleId: memberships.roleId, total: count() })
        .from(memberships)
        .where(and(eq(memberships.organizationId, orgId), inArray(memberships.roleId, ids)))
        .groupBy(memberships.roleId),
    ]);

    return rows.map((r) => ({
      ...r,
      permissions: perms.filter((p) => p.roleId === r.id).map((p) => p.key).sort(),
      memberCount: counts.find((c) => c.roleId === r.id)?.total ?? 0,
    }));
  }
}