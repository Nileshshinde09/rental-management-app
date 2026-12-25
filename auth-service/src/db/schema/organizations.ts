import { sql } from 'drizzle-orm';
import { index, pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { users } from './users';

/**
 * An organization is an owner's workspace. Auth owns only its identity and lifecycle;
 * business settings (country, timezone, currency) live in core-service's `workspaces` table.
 */
export const organizations = pgTable(
  'organizations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull().unique(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: tz('created_at').defaultNow().notNull(),
    updatedAt: tz('updated_at').defaultNow().notNull(),
    deletedAt: tz('deleted_at'), // soft delete; a daily job purges after the grace period
  },
  (t) => [index('organizations_deleted_idx').on(t.deletedAt).where(sql`${t.deletedAt} is not null`)],
);
