import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersService } from './users/users.service';
import { UsersController } from './users/users.controller';
import { UsersModule } from './users/users.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { MembershipsService } from './memberships/memberships.service';
import { MembershipsController } from './memberships/memberships.controller';
import { MembershipsModule } from './memberships/memberships.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsService } from './permissions/permissions.service';
import { PermissionsController } from './permissions/permissions.controller';
import { PermissionsModule } from './permissions/permissions.module';
import { SessionsModule } from './sessions/sessions.module';
import { InvitationsService } from './invitations/invitations.service';
import { InvitationsController } from './invitations/invitations.controller';
import { InvitationsModule } from './invitations/invitations.module';
import { PasswordResetModule } from './password-reset/password-reset.module';
import { DbModule } from './db/db.module';
import { validateEnv } from './common/config';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';
import { HealthController } from './health/health.controller';
import { MailModule } from './mail/mail.module';
import { EmailVerificationModule } from './email-verification/email-verification.module';
import { PermissionsGuard } from './permissions/permissions.guard';
import { SessionsController } from './sessions/sessions.controller';
import { OAuthService } from './oauth/oauth.service';
import { GoogleStrategy } from './oauth/google.strategy';
import { FacebookStrategy } from './oauth/facebook.strategy';
import { OAuthModule } from './oauth/oauth.module';
import { OutboxRelayModule } from './outbox-relay/outbox-relay.module';
import { RabbitMQPublisherService } from './outbox-relay/rabbitmq-publisher.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    DbModule,
    MailModule,
    PermissionsModule,
    UsersModule,
    SessionsModule,
    OAuthModule,
    AuthModule,
    EmailVerificationModule,
    PasswordResetModule,
    OrganizationsModule,
    RolesModule,
    MembershipsModule,
    InvitationsModule,
    OutboxRelayModule,
  ],
  controllers: [
    AppController,
    UsersController,
    MembershipsController,
    PermissionsController,
    InvitationsController,
    HealthController,
    SessionsController,
  ],
  providers: [
    AppService,
    OAuthService,
    {
      provide: GoogleStrategy,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        c.get('GOOGLE_CLIENT_ID') && c.get('GOOGLE_CLIENT_SECRET')
          ? new GoogleStrategy(c)
          : null,
    },
    {
      provide: FacebookStrategy,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        c.get('FACEBOOK_APP_ID') && c.get('FACEBOOK_APP_SECRET')
          ? new FacebookStrategy(c)
          : null,
    },
    UsersService,
    MembershipsService,
    RabbitMQPublisherService,
    PermissionsService,
    InvitationsService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
