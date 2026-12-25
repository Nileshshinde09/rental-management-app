import { index, integer, pgTable, text, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { authProvider } from './enums';
import { users } from './users';

/** Google / Facebook logins linked to a user. */
export const authIdentities = pgTable(
  'auth_identities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    provider: authProvider('provider').notNull(),
    providerUserId: varchar('provider_user_id', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('auth_identities_provider_uq').on(t.provider, t.providerUserId),
    index('auth_identities_user_idx').on(t.userId),
  ],
);

/** One-time codes for phone login and phone verification. Store only the hash. */
export const phoneOtps = pgTable(
  'phone_otps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phone: varchar('phone', { length: 20 }).notNull(),
    codeHash: text('code_hash').notNull(),
    purpose: varchar('purpose', { length: 20 }).notNull().default('login'), // login | verify
    attempts: integer('attempts').notNull().default(0),
    expiresAt: tz('expires_at').notNull(),
    consumedAt: tz('consumed_at'),
    ipAddress: varchar('ip_address', { length: 45 }),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('phone_otps_phone_idx').on(t.phone, t.createdAt),
    index('phone_otps_expires_idx').on(t.expiresAt),
  ],
);
