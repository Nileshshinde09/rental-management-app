export const PERMISSIONS = {
  ORGANIZATION_UPDATE: 'organization:update',
  ORGANIZATION_DELETE: 'organization:delete',
  MEMBERS_READ: 'members:read',
  MEMBERS_UPDATE: 'members:update',
  MEMBERS_REMOVE: 'members:remove',
  INVITATIONS_READ: 'invitations:read',
  INVITATIONS_CREATE: 'invitations:create',
  INVITATIONS_REVOKE: 'invitations:revoke',
  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_CATALOG: ReadonlyArray<{ key: PermissionKey; description: string }> = [
  { key: PERMISSIONS.ORGANIZATION_UPDATE, description: 'Edit organization name and slug' },
  { key: PERMISSIONS.ORGANIZATION_DELETE, description: 'Delete the organization' },
  { key: PERMISSIONS.MEMBERS_READ, description: 'View members' },
  { key: PERMISSIONS.MEMBERS_UPDATE, description: 'Change member roles and suspend members' },
  { key: PERMISSIONS.MEMBERS_REMOVE, description: 'Remove members' },
  { key: PERMISSIONS.INVITATIONS_READ, description: 'View invitations' },
  { key: PERMISSIONS.INVITATIONS_CREATE, description: 'Send and resend invitations' },
  { key: PERMISSIONS.INVITATIONS_REVOKE, description: 'Revoke invitations' },
  { key: PERMISSIONS.ROLES_READ, description: 'View roles and permissions' },
  { key: PERMISSIONS.ROLES_MANAGE, description: 'Create, edit and delete custom roles' },
];

export interface SystemRoleDef {
  name: string;
  description: string;
  permissions: 'all' | readonly PermissionKey[];
}

export const SYSTEM_ROLES: readonly SystemRoleDef[] = [
  { name: 'owner', description: 'Full control of the organization', permissions: 'all' },
  {
    name: 'admin',
    description: 'Manages members, invitations and roles',
    permissions: Object.values(PERMISSIONS).filter((k) => k !== PERMISSIONS.ORGANIZATION_DELETE),
  },
  { name: 'member', description: 'Standard member', permissions: [PERMISSIONS.MEMBERS_READ] },
];