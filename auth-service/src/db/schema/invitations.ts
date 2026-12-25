import { index, jsonb, pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { organizations } from './organizations';
import { roles } from './roles';
import { users } from './users';

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 20 }), // optional, for SMS / WhatsApp delivery
    roleId: uuid('role_id').notNull().references(() => roles.id),
    // Opaque to auth. The requesting service puts what it needs here (e.g. { tenancyId } or
    // { propertyIds }) and gets it back in the invitation.accepted event.
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    tokenHash: text('token_hash').notNull().unique(),
    invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
    expiresAt: tz('expires_at').notNull(),
    acceptedAt: tz('accepted_at'),
    revokedAt: tz('revoked_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('invitations_org_email_idx').on(t.organizationId, t.email),
    index('invitations_expires_idx').on(t.expiresAt),
  ],
);
