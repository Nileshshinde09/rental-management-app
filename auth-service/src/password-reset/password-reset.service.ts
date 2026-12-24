import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { DRIZZLE } from '../common/config';
import { generateToken, hashToken } from '../common/token.util';
import type { DrizzleDB } from '../db/db.types';
import { passwordResetTokens, sessions, users } from '../db/schema';
import { MailService } from '../mail/mail.service';
import { hashPassword } from '../users/password.util';
import { UsersService } from '../users/users.service';

const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);
  private readonly appUrl: string;

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly users: UsersService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  /** Always resolves quietly, so the response never reveals whether the email exists. */
  async requestReset(email: string): Promise<void> {
    try {
      const user = await this.users.findForAuth(email);
      if (!user || !user.isActive) return;

      const { token, tokenHash } = generateToken();
      await this.db.transaction(async (tx) => {
        // only the newest link works
        await tx
          .update(passwordResetTokens)
          .set({ usedAt: new Date() })
          .where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));
        await tx.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + RESET_TTL_MS),
        });
      });

      await this.mail.send({
        to: user.email,
        subject: 'Reset your password',
        text:
          `We received a request to reset your password.\n\n` +
          `${this.appUrl}/reset-password?token=${token}\n\n` +
          `This link expires in 1 hour. If you didn't ask for this, you can ignore this email.`,
      });
    } catch (err) {
      this.logger.error(`Password reset request failed: ${String(err)}`);
    }
  }

  async reset(token: string, newPassword: string): Promise<void> {
    const passwordHash = await hashPassword(newPassword);
    const now = new Date();

    await this.db.transaction(async (tx) => {
      // claim the token: single use, even under concurrent requests
      const [row] = await tx
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.tokenHash, hashToken(token)),
            isNull(passwordResetTokens.usedAt),
            gt(passwordResetTokens.expiresAt, now),
          ),
        )
        .returning({ userId: passwordResetTokens.userId });
      if (!row) throw new BadRequestException('This reset link is invalid or has expired');

      await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, row.userId));
      // anyone holding an old session is signed out
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(and(eq(sessions.userId, row.userId), isNull(sessions.revokedAt)));
    });
  }
}