import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { users } from './users';

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: tz('expires_at').notNull(),
    usedAt: tz('used_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [index('prt_user_idx').on(t.userId), index('prt_expires_idx').on(t.expiresAt)],
);

export const emailVerificationTokens = pgTable(
  'email_verification_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: tz('expires_at').notNull(),
    usedAt: tz('used_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [index('evt_user_idx').on(t.userId), index('evt_expires_idx').on(t.expiresAt)],
);
export const oauthLoginCodes = pgTable(
  'oauth_login_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull().unique(),
    expiresAt: tz('expires_at').notNull(),
    usedAt: tz('used_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [index('oauth_login_codes_user_idx').on(t.userId), index('oauth_login_codes_expires_idx').on(t.expiresAt)],
);