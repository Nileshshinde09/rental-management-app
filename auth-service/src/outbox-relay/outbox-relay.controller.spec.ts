import { Test, TestingModule } from '@nestjs/testing';
import { OutboxRelayController } from './outbox-relay.controller';

describe('OutboxRelayController', () => {
  let controller: OutboxRelayController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OutboxRelayController],
    }).compile();

    controller = module.get<OutboxRelayController>(OutboxRelayController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
