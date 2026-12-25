import { ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { beginOAuthState, isOAuthCallback, verifyOAuthState } from './oauth-state';
import type { OAuthRequest } from './oauth-state';

/** Shared by both guards: provider enabled? then start or verify the state cookie. */
function prepare(config: ConfigService, requiredEnv: string[], context: ExecutionContext): void {
  if (requiredEnv.some((key) => !config.get<string>(key))) {
    throw new NotFoundException('This login method is not enabled');
  }
  const http = context.switchToHttp();
  const req = http.getRequest<OAuthRequest>();
  const res = http.getResponse<Response>();
  const secure = config.get<string>('NODE_ENV') === 'production';

  if (isOAuthCallback(req)) verifyOAuthState(req, res, secure);
  else beginOAuthState(req, res, secure);
}

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  constructor(private readonly config: ConfigService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    prepare(this.config, ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], context);
    return super.canActivate(context);
  }

  getAuthenticateOptions(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<OAuthRequest>();
    // `state` is only set when starting the flow; prompt makes Google show the account chooser
    return { session: false, state: req.oauthState, prompt: 'select_account' };
  }
}

@Injectable()
export class FacebookAuthGuard extends AuthGuard('facebook') {
  constructor(private readonly config: ConfigService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    prepare(this.config, ['FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'], context);
    return super.canActivate(context);
  }

  getAuthenticateOptions(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<OAuthRequest>();
    return { session: false, state: req.oauthState };
  }
}