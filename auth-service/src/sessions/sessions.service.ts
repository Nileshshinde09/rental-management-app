import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, eq, gt, desc, isNotNull, isNull, lt, ne, or } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { DRIZZLE } from '../common/config';
import type { DrizzleDB } from '../db/db.types';
import {
  sessions,
  users,
} from '../db/schema';
import type { AuthContext } from '../auth/auth.types';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const TOUCH_INTERVAL_MS = 5 * 60 * 1000; // update lastUsedAt at most every 5 minutes

interface CreateSessionParams {
  userId: string;
  activeOrganizationId?: string | null;
  userAgent?: string;
  ipAddress?: string;
  ttlMs?: number;
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** Returns the raw token once. Only its SHA-256 is stored. */
  async create(
    params: CreateSessionParams,
  ): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + (params.ttlMs ?? DEFAULT_TTL_MS));

    await this.db.insert(sessions).values({
      userId: params.userId,
      activeOrganizationId: params.activeOrganizationId ?? null,
      tokenHash: this.hashToken(token),
      userAgent: params.userAgent?.slice(0, 512),
      ipAddress: params.ipAddress?.slice(0, 45),
      expiresAt,
    });

    return { token, expiresAt };
  }
  async listForUser(userId: string, currentSessionId: string) {
    const rows = await this.db
      .select({
        id: sessions.id,
        ipAddress: sessions.ipAddress,
        userAgent: sessions.userAgent,
        lastUsedAt: sessions.lastUsedAt,
        createdAt: sessions.createdAt,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, userId),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(sessions.lastUsedAt));
    return rows.map((r) => ({ ...r, isCurrent: r.id === currentSessionId }));
  }

  /** Only ever revokes the caller's own sessions. */
  async revokeOwn(userId: string, sessionId: string): Promise<boolean> {
    const rows = await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(sessions.id, sessionId),
          eq(sessions.userId, userId),
          isNull(sessions.revokedAt),
        ),
      )
      .returning({ id: sessions.id });
    return rows.length > 0;
  }
  async validate(token: string): Promise<AuthContext | null> {
    const [row] = await this.db
      .select({
        sessionId: sessions.id,
        userId: sessions.userId,
        activeOrganizationId: sessions.activeOrganizationId,
        lastUsedAt: sessions.lastUsedAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, this.hashToken(token)),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, new Date()),
          eq(users.isActive, true),
        ),
      )
      .limit(1);

    if (!row) return null;

    if (Date.now() - row.lastUsedAt.getTime() > TOUCH_INTERVAL_MS) {
      void this.touch(row.sessionId); // fire and forget, don't slow the request
    }

    return {
      sessionId: row.sessionId,
      userId: row.userId,
      activeOrganizationId: row.activeOrganizationId,
    };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
  }

  async revokeAllForUser(
    userId: string,
    exceptSessionId?: string,
  ): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(sessions.userId, userId),
          isNull(sessions.revokedAt),
          exceptSessionId ? ne(sessions.id, exceptSessionId) : undefined,
        ),
      );
  }
  
  async setActiveOrganization(
    sessionId: string,
    organizationId: string | null,
  ): Promise<void> {
    await this.db
      .update(sessions)
      .set({ activeOrganizationId: organizationId })
      .where(eq(sessions.id, sessionId));
  }

  /** Deletes expired and revoked rows. Called opportunistically on login. */
  async purgeStale(): Promise<void> {
    await this.db
      .delete(sessions)
      .where(
        or(lt(sessions.expiresAt, new Date()), isNotNull(sessions.revokedAt)),
      );
  }

  private async touch(sessionId: string): Promise<void> {
    try {
      await this.db
        .update(sessions)
        .set({ lastUsedAt: new Date() })
        .where(eq(sessions.id, sessionId));
    } catch (err) {
      this.logger.warn(`Failed to update lastUsedAt: ${String(err)}`);
    }
  }
}
