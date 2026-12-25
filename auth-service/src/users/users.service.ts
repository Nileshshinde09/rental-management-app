import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { count, eq, ilike, or, sql } from 'drizzle-orm';
import { AuthStrategy, DRIZZLE } from '../common/config';
import type { DrizzleDB } from '../db/db.types';
import { authIdentities, users } from '../db/schema';
import type {
  CreateUserDto,
  ListUsersQuery,
  UpdateUserDto,
} from './dto/user.schemas';
import { hashPassword, verifyPassword } from './password.util';
import { SessionsService } from 'src/sessions/sessions.service';

// passwordHash is deliberately absent, so it can never leak through an API response
export const publicColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  emailVerifiedAt: users.emailVerifiedAt,
  isActive: users.isActive,
  phone: users.phone,
  phoneVerifiedAt: users.phoneVerifiedAt,
  deletionRequestedAt: users.deletionRequestedAt,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
} as const;

export type PublicUser = Omit<typeof users.$inferSelect, 'passwordHash'>;

@Injectable()
export class UsersService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly sessions: SessionsService,
  ) {}
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    keepSessionId: string,
  ) {
    const [isCred] = await this.db
      .select({ provider: authIdentities.provider })
      .from(authIdentities)
      .where(eq(authIdentities.userId, userId));
    if (!isCred || isCred.provider !== AuthStrategy.CREDENTIALS)
      throw new BadRequestException(
        "Incorrect Auth Strategy or It's not present.",
      );
    const [row] = await this.db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    // 400, not 401: your apiFetch clears the local session on any 401
    if (
      !row ||
      !(await verifyPassword(currentPassword, row.passwordHash as string))
    ) {
      throw new BadRequestException('Current password is incorrect');
    }
    await this.db
      .update(users)
      .set({
        passwordHash: await hashPassword(newPassword),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
    await this.sessions.revokeAllForUser(userId, keepSessionId); // sign out every other device
  }
  async create(dto: CreateUserDto): Promise<PublicUser> {
    const passwordHash = await hashPassword(dto.password);
    try {
      const user = await this.db.transaction(async (tx) => {
        const [created] = await tx
          .insert(users)
          .values({
            email: dto.email,
            name: dto.name,
            passwordHash,
          })
          .returning(publicColumns);

        if (!created) {
          throw new Error('Failed to insert user');
        }

        await tx.insert(authIdentities).values({
          email: dto.email,
          provider: dto.strategy,
          providerUserId: null,
          userId: created.id,
        });

        return created;
      });

      return user;
    } catch (err) {
      throw this.mapDbError(err);
    }
  }

  async findAll(query: ListUsersQuery) {
    const { page, limit, search } = query;
    const where = search
      ? or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`))
      : undefined;

    const [items, [{ total }]] = await Promise.all([
      this.db
        .select(publicColumns)
        .from(users)
        .where(where)
        .orderBy(users.createdAt)
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(users).where(where),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<PublicUser> {
    const [user] = await this.db
      .select(publicColumns)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Public lookup by email (no password hash). */
  async findByEmail(email: string): Promise<PublicUser | null> {
    const [user] = await this.db
      .select(publicColumns)
      .from(users)
      .where(sql`lower(${users.email}) = ${email.toLowerCase()}`)
      .limit(1);
    return user ?? null;
  }

  /** For the auth module only: includes passwordHash. Never return this from a controller. */
  async findForAuth(email: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email.toLowerCase()}`)
      .limit(1);
    return user ?? null;
  }

  async update(id: string, dto: UpdateUserDto): Promise<PublicUser> {
    const values: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (dto.name !== undefined) values.name = dto.name;
    if (dto.isActive !== undefined) values.isActive = dto.isActive;
    if (dto.password !== undefined)
      values.passwordHash = await hashPassword(dto.password);
    if (dto.email !== undefined) {
      values.email = dto.email;
      values.emailVerifiedAt = null; // a changed address must be verified again
    }

    try {
      const [user] = await this.db
        .update(users)
        .set(values)
        .where(eq(users.id, id))
        .returning(publicColumns);
      if (!user) throw new NotFoundException('User not found');
      return user;
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      throw this.mapDbError(err);
    }
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });
    if (deleted.length === 0) throw new NotFoundException('User not found');
  }

  private mapDbError(err: unknown): unknown {
    // Drizzle may wrap the pg error, so check both places for the code
    const e = err as { code?: string; cause?: { code?: string } };
    const code = e?.code ?? e?.cause?.code;
    if (code === '23505')
      return new ConflictException('Email is already in use');
    return err;
  }
}
