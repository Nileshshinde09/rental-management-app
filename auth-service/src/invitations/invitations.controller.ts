import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator';
import { CurrentOrg } from '../auth/decorators/current-org.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PERMISSIONS } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import {
  acceptInvitationSchema,
  sendInvitationSchema,
} from './invitations.schemas';
import type {
  AcceptInvitationDto,
  SendInvitationDto,
} from './invitations.schemas';
import { InvitationsService } from './invitations.service';

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  // --- invitee side: declared first so "mine" can never be read as an id ---

  @Get('mine/:email')
  mine(@Param('email') email: string) {
    return this.invitations.listMine(email);
  }

  @Post('accept-by-id')
  @HttpCode(HttpStatus.OK)
  accept(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(acceptInvitationSchema))
    dto: AcceptInvitationDto,
  ) {
    return this.invitations.acceptById(auth.userId, dto.invitationId);
  }

  // --- admin side ---

  @Get()
  @RequirePermission(PERMISSIONS.INVITATIONS_READ)
  list(@CurrentOrg() orgId: string) {
    return this.invitations.list(orgId);
  }

  @Post()
  @RequirePermission(PERMISSIONS.INVITATIONS_CREATE)
  send(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Body(new ZodValidationPipe(sendInvitationSchema)) dto: SendInvitationDto,
  ) {
    return this.invitations.send(auth, orgId, dto);
  }

  @Post(':id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.INVITATIONS_REVOKE)
  revoke(@CurrentOrg() orgId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.invitations.revoke(orgId, id);
  }

  @Post(':id/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.INVITATIONS_CREATE)
  resend(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invitations.resend(auth, orgId, id);
  }
}
