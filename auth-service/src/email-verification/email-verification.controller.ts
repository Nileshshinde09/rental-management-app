import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public } from '../auth/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { EmailVerificationService } from './email-verification.service';

const verifySchema = z.object({ token: z.string().min(20).max(200) });
const resendSchema = z.object({ email: z.string().trim().toLowerCase().max(255).pipe(z.email()) });

@Public()
@Controller('auth')
export class EmailVerificationController {
  constructor(private readonly verification: EmailVerificationService) {}

  @Post('verify-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  verify(@Body(new ZodValidationPipe(verifySchema)) dto: z.output<typeof verifySchema>) {
    return this.verification.verify(dto.token);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  resend(@Body(new ZodValidationPipe(resendSchema)) dto: z.output<typeof resendSchema>): void {
    void this.verification.resend(dto.email);
  }
}