import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthModule } from '../auth/auth.module';
import { EmailVerificationModule } from '../email-verification/email-verification.module';
import { OAuthController } from './oauth.controller';
import { OAuthService } from './oauth.service';
import { GoogleStrategy } from './google.strategy';
import { FacebookStrategy } from './facebook.strategy';

@Module({
  imports: [
    PassportModule.register({ session: false }),
    AuthModule, // ← provides AuthService to OAuthController
    EmailVerificationModule, // ← provides EmailVerificationService to OAuthService
  ],
  controllers: [OAuthController],
  providers: [OAuthService, GoogleStrategy, FacebookStrategy],
})
export class OAuthModule {}
