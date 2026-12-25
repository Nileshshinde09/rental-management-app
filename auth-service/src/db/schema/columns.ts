import { timestamp } from 'drizzle-orm/pg-core';

/** timestamptz. Every timestamp in this schema is timezone-aware. */
export const tz = (name: string) => timestamp(name, { withTimezone: true });
