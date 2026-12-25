import { sql } from 'drizzle-orm';
import { boolean, pgTable, text, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    // nullable: accounts created through Google/Facebook may have no password
    passwordHash: text('password_hash'),
    phone: varchar('phone', { length: 20 }).unique(),
    phoneVerifiedAt: tz('phone_verified_at'),
    emailVerifiedAt: tz('email_verified_at'),
    isActive: boolean('is_active').notNull().default(true),
    // set when the user asks to delete their account; a daily job finalizes it after the grace period
    deletionRequestedAt: tz('deletion_requested_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
    updatedAt: tz('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('users_email_lower_uq').on(sql`lower(${t.email})`)],
);
