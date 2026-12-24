import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { DRIZZLE } from '../common/config';
import { generateToken, hashToken } from '../common/token.util';
import type { DrizzleDB } from '../db/db.types';
import { emailVerificationTokens, users } from '../db/schema';
import { MailService } from '../mail/mail.service';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);
  private readonly appUrl: string;

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  /** Never throws: registration must succeed even if the email can't go out. */
  async sendVerification(userId: string, email: string, name: string): Promise<void> {
    try {
      const { token, tokenHash } = generateToken();
      await this.db.transaction(async (tx) => {
        await tx
          .update(emailVerificationTokens)
          .set({ usedAt: new Date() })
          .where(and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.usedAt)));
        await tx.insert(emailVerificationTokens).values({
          userId,
          tokenHash,
          expiresAt: new Date(Date.now() + VERIFY_TTL_MS),
        });
      });
      await this.mail.send({
        to: email,
        subject: 'Verify your email address',
        text:
          `Hi ${name},\n\nConfirm your email address to finish setting up your account:\n\n` +
          `${this.appUrl}/verify-email?token=${token}\n\nThis link expires in 24 hours.`,
      });
    } catch (err) {
      this.logger.error(`Could not send verification email: ${String(err)}`);
    }
  }

  async resend(email: string): Promise<void> {
    try {
      const [user] = await this.db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          emailVerifiedAt: users.emailVerifiedAt,
          isActive: users.isActive,
        })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(1);
      if (!user || !user.isActive || user.emailVerifiedAt) return;
      await this.sendVerification(user.id, user.email, user.name);
    } catch (err) {
      this.logger.error(`Resend verification failed: ${String(err)}`);
    }
  }

  async verify(token: string): Promise<void> {
    const now = new Date();
    await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(emailVerificationTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(emailVerificationTokens.tokenHash, hashToken(token)),
            isNull(emailVerificationTokens.usedAt),
            gt(emailVerificationTokens.expiresAt, now),
          ),
        )
        .returning({ userId: emailVerificationTokens.userId });
      if (!row) throw new BadRequestException('This verification link is invalid or has expired');

      await tx
        .update(users)
        .set({ emailVerifiedAt: now, updatedAt: now })
        .where(and(eq(users.id, row.userId), isNull(users.emailVerifiedAt)));
    });
  }
}