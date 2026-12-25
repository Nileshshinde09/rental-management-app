import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';

/**
 * Transactional outbox. Written in the SAME transaction as the change it describes, then a
 * relay publishes unpublished rows to the broker. Gives at-least-once delivery without 2-phase commit.
 * Published by auth: user.created|updated|deleted, organization.created|updated|deleted|purged,
 * membership.added|removed|suspended|reactivated, invitation.accepted
 */
export const domainEvents = pgTable(
  'domain_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: varchar('type', { length: 80 }).notNull(),
    aggregateType: varchar('aggregate_type', { length: 40 }).notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    organizationId: uuid('organization_id'), // plain column: events must outlive the row they describe
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    createdAt: tz('created_at').defaultNow().notNull(),
    publishedAt: tz('published_at'),
  },
  (t) => [
    index('domain_events_unpublished_idx').on(t.createdAt).where(sql`${t.publishedAt} is null`),
    index('domain_events_aggregate_idx').on(t.aggregateType, t.aggregateId),
  ],
);
