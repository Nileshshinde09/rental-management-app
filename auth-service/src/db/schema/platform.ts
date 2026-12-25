import { index, integer, jsonb, pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import { tz } from './columns';
import { actorType, jobStatus } from './enums';
import { organizations } from './organizations';
import { users } from './users';

/** Security-relevant actions: logins, role changes, member removals, session revocations. */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorType: actorType('actor_type').notNull().default('user'),
    action: varchar('action', { length: 80 }).notNull(),
    entityType: varchar('entity_type', { length: 60 }),
    entityId: uuid('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ipAddress: varchar('ip_address', { length: 45 }),
    createdAt: tz('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('audit_logs_org_idx').on(t.organizationId, t.createdAt),
    index('audit_logs_entity_idx').on(t.entityType, t.entityId),
    index('audit_logs_created_idx').on(t.createdAt),
  ],
);

export const jobRuns = pgTable(
  'job_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    jobName: varchar('job_name', { length: 100 }).notNull(),
    status: jobStatus('status').notNull().default('running'),
    startedAt: tz('started_at').defaultNow().notNull(),
    finishedAt: tz('finished_at'),
    durationMs: integer('duration_ms'),
    result: jsonb('result').$type<Record<string, unknown>>(),
    error: text('error'),
  },
  (t) => [index('job_runs_name_idx').on(t.jobName, t.startedAt)],
);
