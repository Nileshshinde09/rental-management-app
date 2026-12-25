import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { notificationChannel, outboundStatus } from './enums';
import { organizations } from './organizations';
import { users } from './users';

/** Outbox for the emails and SMS auth sends itself (verification, reset, invitations, OTP). */
export const outboundMessages = pgTable(
  'outbound_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id, {
      onDelete: 'set null',
    }),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    channel: notificationChannel('channel').notNull(),
    toAddress: varchar('to_address', { length: 320 }).notNull(),
    template: varchar('template', { length: 80 }).notNull(),
    payload: jsonb('payload')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    status: outboundStatus('status').notNull().default('queued'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: tz('next_attempt_at').defaultNow().notNull(),
    lastError: text('last_error'),
    providerMessageId: varchar('provider_message_id', { length: 255 }),
    sentAt: tz('sent_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
    processingAt: tz('processing_at'),
  },
  (t) => [
    index('outbound_due_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.status} = 'queued'`),
    index('outbound_provider_idx')
      .on(t.providerMessageId)
      .where(sql`${t.providerMessageId} is not null`),
    index('outbound_created_idx').on(t.createdAt),
  ],
);
