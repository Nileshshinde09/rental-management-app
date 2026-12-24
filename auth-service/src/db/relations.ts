
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  users: {
    memberships: r.many.memberships({
      from: r.users.id,
      to: r.memberships.userId,
    }),
    sessions: r.many.sessions({
      from: r.users.id,
      to: r.sessions.userId,
    }),
  },

  organizations: {
    memberships: r.many.memberships({
      from: r.organizations.id,
      to: r.memberships.organizationId,
    }),
    roles: r.many.roles({
      from: r.organizations.id,
      to: r.roles.organizationId,
    }),
    invitations: r.many.invitations({
      from: r.organizations.id,
      to: r.invitations.organizationId,
    }),
  },

  memberships: {
    user: r.one.users({
      from: r.memberships.userId,
      to: r.users.id,
    }),
    organization: r.one.organizations({
      from: r.memberships.organizationId,
      to: r.organizations.id,
    }),
    role: r.one.roles({
      from: r.memberships.roleId,
      to: r.roles.id,
    }),
  },

  roles: {
    organization: r.one.organizations({
      from: r.roles.organizationId,
      to: r.organizations.id,
    }),
    rolePermissions: r.many.rolePermissions({
      from: r.roles.id,
      to: r.rolePermissions.roleId,
    }),
  },

  rolePermissions: {
    role: r.one.roles({
      from: r.rolePermissions.roleId,
      to: r.roles.id,
    }),
    permission: r.one.permissions({
      from: r.rolePermissions.permissionId,
      to: r.permissions.id,
    }),
  },

  permissions: {
    rolePermissions: r.many.rolePermissions({
      from: r.permissions.id,
      to: r.rolePermissions.permissionId,
    }),
  },

  invitations: {
    organization: r.one.organizations({
      from: r.invitations.organizationId,
      to: r.organizations.id,
    }),
    role: r.one.roles({
      from: r.invitations.roleId,
      to: r.roles.id,
    }),
  },

  sessions: {
    user: r.one.users({
      from: r.sessions.userId,
      to: r.users.id,
    }),
  },
}));
