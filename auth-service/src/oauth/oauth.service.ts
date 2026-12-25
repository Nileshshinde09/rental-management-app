import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { DRIZZLE } from '../common/config';
import { isUniqueViolation } from '../common/db-errors';
import { generateToken, hashToken } from '../common/token.util';
import type { DrizzleDB } from '../db/db.types';
import { authIdentities, oauthLoginCodes, sessions, users } from '../db/schema';
import { EmailVerificationService } from '../email-verification/email-verification.service';
import { OAuthError } from './oauth.types';
import type { OAuthProfile } from './oauth.types';

const LOGIN_CODE_TTL_MS = 60 * 1000;

@Injectable()
export class OAuthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly verification: EmailVerificationService,
  ) {}

  /** Maps a provider profile to a local user, linking or creating accounts as needed. */
  async resolveUser(profile: OAuthProfile): Promise<string> {
    try {
      return await this.resolveOnce(profile);
    } catch (err) {
      // two parallel first logins can both try to insert; the loser just looks the winner up
      if (isUniqueViolation(err)) return this.resolveOnce(profile);
      throw err;
    }
  }

  private async resolveOnce(p: OAuthProfile): Promise<string> {
    // 1. this provider account has signed in before
    const [known] = await this.db
      .select({ userId: authIdentities.userId, isActive: users.isActive })
      .from(authIdentities)
      .innerJoin(users, eq(users.id, authIdentities.userId))
      .where(
        and(
          eq(authIdentities.provider, p.provider),
          eq(authIdentities.providerUserId, p.providerUserId),
        ),
      )
      .limit(1);
    if (known) {
      if (!known.isActive) throw new OAuthError('account_disabled');
      return known.userId;
    }

    // 2. first time: we need an email to attach the account to
    if (!p.email) throw new OAuthError('email_required');
    const email = p.email.toLowerCase();

    const [existing] = await this.db
      .select({
        id: users.id,
        isActive: users.isActive,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);

    if (existing) {
      // Never attach a login to an account just because the emails look equal:
      // only when the provider vouches that this person controls the address.
      if (!p.emailVerified) throw new OAuthError('account_exists');
      if (!existing.isActive) throw new OAuthError('account_disabled');

      const now = new Date();
      await this.db.transaction(async (tx) => {
        await tx.insert(authIdentities).values({
          userId: existing.id,
          provider: p.provider,
          providerUserId: p.providerUserId,
          email,
        });
        if (!existing.emailVerifiedAt) {
          // Pre-hijacking defence: someone could have registered this address with a password
          // they chose, never proving it was theirs. Now the real owner has proven it,
          // so remove that password and every session opened with it.
          await tx
            .update(users)
            .set({ emailVerifiedAt: now, passwordHash: null, updatedAt: now })
            .where(eq(users.id, existing.id));
          await tx
            .delete(authIdentities)
            .where(
              and(
                eq(authIdentities.userId, existing.id),
                eq(authIdentities.provider, 'credentials'),
              ),
            );
          await tx
            .update(sessions)
            .set({ revokedAt: now })
            .where(
              and(eq(sessions.userId, existing.id), isNull(sessions.revokedAt)),
            );
        }
      });
      return existing.id;
    }

    // 3. brand-new person
    const name = (p.name?.trim() || email.split('@')[0]).slice(0, 255);
    const now = new Date();
    const userId = await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({
          email,
          name,
          passwordHash: null,
          emailVerifiedAt: p.emailVerified ? now : null,
        })
        .returning({ id: users.id });
      await tx.insert(authIdentities).values({
        userId: created.id,
        provider: p.provider,
        providerUserId: p.providerUserId,
        email,
      });
      return created.id;
    });
    if (!p.emailVerified)
      void this.verification.sendVerification(userId, email, name);
    return userId;
  }

  /** The backend callback redirects the browser with this code instead of a session token. */
  async issueLoginCode(userId: string): Promise<string> {
    const { token, tokenHash } = generateToken();
    await this.db.insert(oauthLoginCodes).values({
      userId,
      codeHash: tokenHash,
      expiresAt: new Date(Date.now() + LOGIN_CODE_TTL_MS),
    });
    return token;
  }

  /** Single use: the update is the claim, so two parallel exchanges can't both win. */
  async redeemLoginCode(code: string): Promise<string> {
    const now = new Date();
    const [row] = await this.db
      .update(oauthLoginCodes)
      .set({ usedAt: now })
      .where(
        and(
          eq(oauthLoginCodes.codeHash, hashToken(code)),
          isNull(oauthLoginCodes.usedAt),
          gt(oauthLoginCodes.expiresAt, now),
        ),
      )
      .returning({ userId: oauthLoginCodes.userId });
    // 400, not 401: the frontend's apiFetch clears the local session on any 401
    if (!row)
      throw new BadRequestException(
        'This login link is invalid or has expired',
      );
    return row.userId;
  }
}
