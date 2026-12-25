import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, desc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { AuthContext } from '../auth/auth.types';
import { DRIZZLE } from '../common/config';
import { generateToken } from '../common/token.util';
import type { DrizzleDB } from '../db/db.types';
import {
  invitations,
  memberships,
  organizations,
  outboxEvents,
  roles,
  users,
} from '../db/schema';
import { MailService } from '../mail/mail.service';
import { PermissionsService } from '../permissions/permissions.service';
import type { SendInvitationDto } from './invitations.schemas';
import { RabbitMQPublisherService } from 'src/outbox-relay/rabbitmq-publisher.service';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const inviter = alias(users, 'inviter');

type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

@Injectable()
export class InvitationsService {
  private readonly appUrl: string;

  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly permissions: PermissionsService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  // ---------- admin side (active organization) ----------

  list(orgId: string) {
    return this.query(orgId);
  }

  async send(auth: AuthContext, orgId: string, dto: SendInvitationDto) {
    const actor = await this.permissions.requireUserPermissions(
      auth.userId,
      orgId,
    );

    const [role] = await this.db
      .select({ id: roles.id })
      .from(roles)
      .where(
        and(
          eq(roles.id, dto.roleId),
          or(isNull(roles.organizationId), eq(roles.organizationId, orgId)),
        ),
      )
      .limit(1);
    if (!role) throw new NotFoundException('Role not found');
    this.permissions.assertCovers(
      actor,
      await this.permissions.getRolePermissionKeys(role.id),
    );

    const [member] = await this.db
      .select({ id: memberships.id })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(
        and(
          eq(memberships.organizationId, orgId),
          sql`lower(${users.email}) = ${dto.email}`,
        ),
      )
      .limit(1);
    if (member) throw new ConflictException('This person is already a member');

    const [pending] = await this.db
      .select({ id: invitations.id })
      .from(invitations)
      .where(
        and(
          eq(invitations.organizationId, orgId),
          sql`lower(${invitations.email}) = ${dto.email}`,
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (pending)
      throw new ConflictException(
        'An invitation for this email is already pending',
      );

    const { tokenHash } = generateToken(); // column is required; acceptance is by id after sign-in
    const [created] = await this.db
      .insert(invitations)
      .values({
        organizationId: orgId,
        email: dto.email,
        roleId: dto.roleId,
        tokenHash,
        invitedBy: auth.userId,
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
      })
      .returning({ id: invitations.id });

    await this.db.insert(outboxEvents).values({
      eventType: 'invitation.email.created',
      routingKey: 'invitation.email.created',
      payload: {
        invitationId: created.id,
        organizationId: orgId,
        email: dto.email,
        roleId: dto.roleId,
        invitedBy: auth.userId,
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS).toISOString(),
      },
    });

    return (await this.query(orgId, created.id))[0];
  }

  async revoke(orgId: string, id: string): Promise<void> {
    const rows = await this.db
      .update(invitations)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(invitations.id, id),
          eq(invitations.organizationId, orgId),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
        ),
      )
      .returning({ id: invitations.id });
    if (rows.length === 0) throw new NotFoundException('Invitation not found');
  }

  async resend(auth: AuthContext, orgId: string, id: string): Promise<void> {
    const { tokenHash } = generateToken();
    const [row] = await this.db
      .update(invitations)
      .set({ tokenHash, expiresAt: new Date(Date.now() + INVITATION_TTL_MS) })
      .where(
        and(
          eq(invitations.id, id),
          eq(invitations.organizationId, orgId),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
        ),
      )
      .returning({
        email: invitations.email,
        id: invitations.id,
        roleId: invitations.roleId,
      });
    if (!row) throw new NotFoundException('Invitation not found');
    await this.db.insert(outboxEvents).values({
      eventType: 'invitation.email.created',
      routingKey: 'invitation.email.created',
      payload: {
        invitationId: row.id,
        organizationId: orgId,
        email: row.email,
        roleId: row.roleId,
        invitedBy: auth.userId,
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS).toISOString(),
      },
    });
    // await this.sendEmail(orgId, auth.userId, row.email);
  }

  // ---------- invitee side (no organization needed) ----------

  async listMine(input_email: string) {
    const email = await this.requireVerifiedEmail(input_email);
    return this.db
      .select({
        id: invitations.id,
        organizationId: organizations.id,
        organizationName: organizations.name,
        organizationSlug: organizations.slug,
        roleName: roles.name,
        invitedByName: inviter.name,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .innerJoin(
        organizations,
        and(
          eq(organizations.id, invitations.organizationId),
          isNull(organizations.deletedAt),
        ),
      )
      .innerJoin(roles, eq(roles.id, invitations.roleId))
      .leftJoin(inviter, eq(inviter.id, invitations.invitedBy))
      .where(
        and(
          sql`lower(${invitations.email}) = ${email}`,
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(invitations.createdAt));
  }

  async acceptById(userId: string, invitationId: string) {
    const email = await this.requireVerifiedEmail(userId);

    return this.db.transaction(async (tx) => {
      // The update is the claim: only one concurrent accept can succeed
      const [inv] = await tx
        .update(invitations)
        .set({ acceptedAt: new Date() })
        .where(
          and(
            eq(invitations.id, invitationId),
            sql`lower(${invitations.email}) = ${email}`,
            isNull(invitations.acceptedAt),
            isNull(invitations.revokedAt),
            gt(invitations.expiresAt, new Date()),
          ),
        )
        .returning({
          organizationId: invitations.organizationId,
          roleId: invitations.roleId,
          invitedBy: invitations.invitedBy,
        });
      if (!inv)
        throw new NotFoundException('Invitation not found or no longer valid');

      const [org] = await tx
        .select({ id: organizations.id, name: organizations.name })
        .from(organizations)
        .where(
          and(
            eq(organizations.id, inv.organizationId),
            isNull(organizations.deletedAt),
          ),
        )
        .limit(1);
      if (!org)
        throw new NotFoundException('This organization no longer exists');

      await tx
        .insert(memberships)
        .values({
          userId,
          organizationId: org.id,
          roleId: inv.roleId,
          invitedBy: inv.invitedBy,
        })
        .onConflictDoNothing();

      return { organizationId: org.id, organizationName: org.name };
    });
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  private async requireVerifiedEmail(input: string): Promise<string> {
    const condition = this.isUuid(input)
      ? eq(users.id, input)
      : eq(users.email, input.trim().toLowerCase());

    const [user] = await this.db
      .select({ email: users.email, emailVerifiedAt: users.emailVerifiedAt })
      .from(users)
      .where(condition)
      .limit(1);

    if (!user) throw new NotFoundException('User not found');
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException(
        'Verify your email address to see and accept invitations',
      );
    }
    return user.email.toLowerCase();
  }

  private async sendEmail(orgId: string, inviterId: string, to: string) {
    const [org] = await this.db
      .select({ name: organizations.name })
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1);
    const [by] = await this.db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, inviterId))
      .limit(1);
    await this.mail.send({
      to,
      subject: `You've been invited to join ${org?.name ?? 'an organization'}`,
      text:
        `${by?.name ?? 'Someone'} invited you to join ${org?.name ?? 'an organization'}.\n\n` +
        `Sign in or create an account with this email address (${to}) to accept:\n` +
        `${this.appUrl}/login\n\nThis invitation expires in 7 days.`,
    });
  }

  private async query(orgId: string, id?: string) {
    const rows = await this.db
      .select({
        id: invitations.id,
        email: invitations.email,
        roleId: invitations.roleId,
        roleName: roles.name,
        invitedByName: inviter.name,
        expiresAt: invitations.expiresAt,
        acceptedAt: invitations.acceptedAt,
        revokedAt: invitations.revokedAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .innerJoin(roles, eq(roles.id, invitations.roleId))
      .leftJoin(inviter, eq(inviter.id, invitations.invitedBy))
      .where(
        and(
          eq(invitations.organizationId, orgId),
          id ? eq(invitations.id, id) : undefined,
        ),
      )
      .orderBy(desc(invitations.createdAt));

    const now = Date.now();
    return rows.map((r) => {
      const status: InvitationStatus = r.acceptedAt
        ? 'accepted'
        : r.revokedAt
          ? 'revoked'
          : r.expiresAt.getTime() <= now
            ? 'expired'
            : 'pending';
      return { ...r, status };
    });
  }
}
