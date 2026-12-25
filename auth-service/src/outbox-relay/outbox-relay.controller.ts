import { Controller } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { OutboxRelayService } from './outbox-relay.service';

@Controller('outbox-relay')
export class OutboxRelayController {
  constructor(private readonly outboxRelayService: OutboxRelayService) {}
  @Cron('*/5 * * * * *')
  async pollOutbox() {
    await this.outboxRelayService.processOutboxEvents();
  }
}
