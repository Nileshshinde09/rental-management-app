import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { forgotPasswordSchema, resetPasswordSchema } from './password-reset.schemas';
import type { ForgotPasswordDto, ResetPasswordDto } from './password-reset.schemas';
import { PasswordResetService } from './password-reset.service';

@Public()
@Controller('auth')
export class PasswordResetController {
  constructor(private readonly passwordReset: PasswordResetService) {}

  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  forgot(@Body(new ZodValidationPipe(forgotPasswordSchema)) dto: ForgotPasswordDto): void {
    // not awaited: constant response time whether or not the email exists
    void this.passwordReset.requestReset(dto.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  reset(@Body(new ZodValidationPipe(resetPasswordSchema)) dto: ResetPasswordDto) {
    return this.passwordReset.reset(dto.token, dto.password);
  }
}