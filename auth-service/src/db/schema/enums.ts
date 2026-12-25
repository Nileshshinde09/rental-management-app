import { pgEnum } from 'drizzle-orm/pg-core';

export const authProvider = pgEnum('auth_provider', [
  'google',
  'meta',
  'credentials',
]);
export const notificationChannel = pgEnum('notification_channel', [
  'email',
  'sms',
  'whatsapp',
]);
export const outboundStatus = pgEnum('outbound_status', [
  'queued',
  'processing',
  'sent',
  'delivered',
  'failed',
  'cancelled',
]);
export const actorType = pgEnum('actor_type', ['user', 'system']);
export const jobStatus = pgEnum('job_status', [
  'running',
  'succeeded',
  'failed',
]);
