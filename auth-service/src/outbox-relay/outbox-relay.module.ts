import { Module } from '@nestjs/common';
import { OutboxRelayController } from './outbox-relay.controller';
import { OutboxRelayService } from './outbox-relay.service';
import { RabbitMQPublisherService } from './rabbitmq-publisher.service';

@Module({
  controllers: [OutboxRelayController],
  providers: [
    OutboxRelayService,
    RabbitMQPublisherService,
  ],
  exports: [RabbitMQPublisherService],
})
export class OutboxRelayModule {}