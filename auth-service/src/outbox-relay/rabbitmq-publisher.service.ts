import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { connect, type ConfirmChannel, type ChannelModel } from 'amqplib';

@Injectable()
export class RabbitMQPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQPublisherService.name);

  private connection!: ChannelModel;
  private channel!: ConfirmChannel;

  async onModuleInit() {
    this.connection = await connect(process.env.RABBITMQ_URL!);

    this.channel = await this.connection.createConfirmChannel();

    await this.channel.assertExchange(process.env.RABBITMQ_EXCHANGE!, 'topic', {
      durable: true,
    });

    this.logger.log('RabbitMQ publisher connected');
  }

  async publish(routingKey: string, event: object) {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not initialized');
    }

    this.channel.publish(
      process.env.RABBITMQ_EXCHANGE!,
      routingKey,
      Buffer.from(JSON.stringify(event)),
      {
        persistent: true,
        contentType: 'application/json',
        messageId: (event as any).id,
      },
    );

    await this.channel.waitForConfirms();
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
