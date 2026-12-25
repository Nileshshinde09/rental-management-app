import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from '../auth/auth.service';
import { Public } from '../auth/decorators/public.decorator';
import { FacebookAuthGuard, GoogleAuthGuard } from './oauth.guards';
import { OAuthRedirectFilter } from './oauth-redirect.filter';
import { exchangeCodeSchema } from './oauth.schemas';
import type { ExchangeCodeDto } from './oauth.schemas';
import { OAuthService } from './oauth.service';
import type { OAuthProfile } from './oauth.types';

@Public()
@Controller('auth')
export class OAuthController {
  private readonly appUrl: string;

  constructor(
    private readonly oauth: OAuthService,
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  // --- Google: the guard redirects the browser to Google, so these handlers never run ---
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  google(): void {}

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  @UseFilters(OAuthRedirectFilter)
  googleCallback(@Req() req: Request, @Res() res: Response) {
    return this.complete(req.user as OAuthProfile, res);
  }

  // --- Facebook ---
  @Get('facebook')
  @UseGuards(FacebookAuthGuard)
  facebook(): void {}

  @Get('facebook/callback')
  @UseGuards(FacebookAuthGuard)
  @UseFilters(OAuthRedirectFilter)
  facebookCallback(@Req() req: Request, @Res() res: Response) {
    return this.complete(req.user as OAuthProfile, res);
  }

  /** Same response as POST /auth/login, so the frontend stores it the same way. */
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async exchange(
    @Body(new ZodValidationPipe(exchangeCodeSchema)) dto: ExchangeCodeDto,
    @Req() req: Request,
  ) {
    const userId = await this.oauth.redeemLoginCode(dto.code);
    return this.auth.startSession(userId, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  private async complete(profile: OAuthProfile, res: Response): Promise<void> {
    const userId = await this.oauth.resolveUser(profile);
    const code = await this.oauth.issueLoginCode(userId);
    res.redirect(
      `${this.appUrl}/auth/callback?code=${encodeURIComponent(code)}`,
    );
  }
}
