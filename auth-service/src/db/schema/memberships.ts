import { index, pgEnum, pgTable, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { organizations } from './organizations';
import { roles } from './roles';
import { users } from './users';

export const membershipStatus = pgEnum('membership_status', ['active', 'suspended']);

export const memberships = pgTable(
  'memberships',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    // no onDelete = NO ACTION: blocks deleting a role that is in use, but still lets a
    // whole-organization purge cascade cleanly (a RESTRICT here would block it)
    roleId: uuid('role_id').notNull().references(() => roles.id),
    status: membershipStatus('status').notNull().default('active'),
    invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
    joinedAt: tz('joined_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('memberships_user_org_uq').on(t.userId, t.organizationId),
    index('memberships_org_idx').on(t.organizationId),
    index('memberships_role_idx').on(t.roleId),
  ],
);
