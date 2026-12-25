import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  Inject,
} from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DRIZZLE } from 'src/common/config';
import type { DrizzleDB } from 'src/db/client';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';
import { logDbError } from 'src/common/db-errors';

interface OutboxEvent {
  id: string;
  event_type: string;
  routing_key: string;
  payload: Record<string, unknown>;
  attempts: number;
}

@Injectable()
export class OutboxRelayService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxRelayService.name);

  private readonly batchSize = 50;
  private readonly pollingInterval = 5000;

  private pollingTimer: ReturnType<typeof setInterval> | undefined;

  private isProcessing = false;

  constructor(
    @Inject(DRIZZLE)
    private readonly db: DrizzleDB,

    private readonly rabbitMQ: RabbitMQPublisherService,
  ) {}

  onModuleInit() {
    this.logger.log('Outbox relay started');

    // Run immediately instead of waiting for the first interval.
    void this.processOutboxEvents();

    this.pollingTimer = setInterval(() => {
      void this.processOutboxEvents();
    }, this.pollingInterval);
  }

  onModuleDestroy() {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }

    this.logger.log('Outbox relay stopped');
  }

  /**
   * Poll pending events and publish them to RabbitMQ.
   */
  async processOutboxEvents(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      await this.db.transaction(async (tx) => {
        // Lock pending events so another relay instance
        // cannot process the same rows simultaneously.
        const result = await tx.execute<OutboxEvent>(sql`
            SELECT
              id,
              event_type,
              routing_key,
              payload,
              attempts
            FROM outbox_events
            WHERE status = 'pending'
            ORDER BY created_at ASC
            LIMIT ${this.batchSize}
            FOR UPDATE SKIP LOCKED
          `);

        const events: OutboxEvent[] = result.rows;
        if (events.length === 0) {
          return;
        }

        this.logger.log(`Processing ${events.length} outbox events`);

        for (const event of events) {
          await this.publishEvent(tx, event);
        }
      });
    } catch (error) {
      logDbError('OutboxRelay.processOutboxEvents', error);
      this.logger.error(
        'Failed to process outbox events',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Publish an individual event to RabbitMQ.
   */
  private async publishEvent(
    tx: Parameters<Parameters<DrizzleDB['transaction']>[0]>[0],
    event: OutboxEvent,
  ): Promise<void> {
    try {
      await this.rabbitMQ.publish(event.routing_key, {
        id: event.id,
        eventType: event.event_type,
        payload: event.payload,
        occurredAt: new Date().toISOString(),
      });

      // Mark as published only after RabbitMQ confirms.
      await tx.execute(sql`
        UPDATE outbox_events
        SET
          status = 'published',
          published_at = NOW(),
          attempts = attempts + 1,
          last_error = NULL
        WHERE id = ${event.id}
      `);

      this.logger.log(`Published event ${event.id} (${event.routing_key})`);
    } catch (error) {
      logDbError('OutboxRelay.processOutboxEvents', error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await tx.execute(sql`
        UPDATE outbox_events
        SET
          attempts = attempts + 1,
          last_error = ${errorMessage}
        WHERE id = ${event.id}
      `);

      this.logger.error(`Failed to publish event ${event.id}: ${errorMessage}`);

      // Do not throw: allow other events in this batch to proceed.
    }
  }
}
