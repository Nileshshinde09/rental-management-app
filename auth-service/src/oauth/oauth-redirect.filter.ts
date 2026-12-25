import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { OAuthError } from './oauth.types';
import type { OAuthErrorCode } from './oauth.types';

/**
 * The callback is a browser navigation, so errors must not be JSON:
 * send the person back to the login page with a code the UI can turn into a message.
 */
@Catch()
export class OAuthRedirectFilter implements ExceptionFilter {
  private readonly logger = new Logger('OAuth');
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;

    let code: OAuthErrorCode = 'oauth_failed';
    if (exception instanceof OAuthError) code = exception.code;
    else if (exception instanceof UnauthorizedException) code = 'access_denied';
    else if (exception instanceof NotFoundException) code = 'not_enabled';
    else if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }
    res.redirect(`${this.appUrl}/login?error=${code}`);
  }
}