import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import type { OAuthProfile } from './oauth.types';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService) {
    super({
      clientID: config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: `${config.getOrThrow<string>('API_PUBLIC_URL')}/auth/google/callback`,
      scope: ['openid', 'email', 'profile'],
    });
  }

  // Only normalizes the profile; finding or creating the user happens in OAuthService.
  validate(_accessToken: string, _refreshToken: string, profile: Profile): OAuthProfile {
    const email = profile.emails?.[0];
    return {
      provider: 'google',
      providerUserId: profile.id,
      email: email?.value ?? null,
      emailVerified: String(email?.verified) === 'true', // Google says whether the address is verified
      name: profile.displayName || null,
    };
  }
}