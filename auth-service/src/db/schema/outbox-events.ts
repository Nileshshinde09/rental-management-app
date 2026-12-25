import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { tz } from './columns';

export const outboxEventStatus = pgEnum('outbox_event_status', [
  'pending',
  'processing',
  'processed',
  'failed',
  'published'
]);

export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventType: varchar('event_type', { length: 100 }).notNull(),
    routingKey: varchar('routing_key', { length: 255 }).notNull(),
    payload: jsonb('payload')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    status: outboxEventStatus('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: tz('next_attempt_at').defaultNow().notNull(),
    lastError: text('last_error'),
    processingAt: tz('processing_at'),
    publishedAt: tz('published_at'),
    processedAt: tz('processed_at'),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('outbox_events_pending_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.status} = 'pending'`),
    index('outbox_events_created_idx').on(t.createdAt),
  ],
);