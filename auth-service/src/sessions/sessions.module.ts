import { Module } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { SessionsController } from './sessions.controller';

@Module({
  providers: [SessionsService,SessionsController],
  exports: [SessionsService,SessionsController],
})
export class SessionsModule {}