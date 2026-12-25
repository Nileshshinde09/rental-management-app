import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-facebook';
import type { OAuthProfile } from './oauth.types';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(config: ConfigService) {
    super({
      clientID: config.getOrThrow<string>('FACEBOOK_APP_ID'),
      clientSecret: config.getOrThrow<string>('FACEBOOK_APP_SECRET'),
      callbackURL: `${config.getOrThrow<string>('API_PUBLIC_URL')}/auth/facebook/callback`,
      scope: ['email', 'public_profile'],
      profileFields: ['id', 'displayName', 'emails'],
      graphAPIVersion: config.get<string>('FACEBOOK_GRAPH_VERSION') ?? 'v25.0',
      enableProof: true, // sends appsecret_proof, required if "Require App Secret" is on
    });
  }

  validate(_accessToken: string, _refreshToken: string, profile: Profile): OAuthProfile {
    return {
      provider: 'meta',
      providerUserId: profile.id,
      email: profile.emails?.[0]?.value ?? null, // missing if the person declined it or has no email on Facebook
      emailVerified: false, // Facebook doesn't tell us, so it is never trusted for linking
      name: profile.displayName || null,
    };
  }
}