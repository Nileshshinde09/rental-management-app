import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator';
import { CurrentOrg } from '../auth/decorators/current-org.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PERMISSIONS } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import {
  setMemberStatusSchema,
  updateMemberRoleSchema,
} from './memberships.schemas';
import type {
  SetMemberStatusDto,
  UpdateMemberRoleDto,
} from './memberships.schemas';
import { MembershipsService } from './memberships.service';

@Controller('members')
export class MembershipsController {
  constructor(private readonly members: MembershipsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.MEMBERS_READ)
  list(@CurrentOrg() orgId: string) {
    return this.members.list(orgId);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.MEMBERS_UPDATE)
  updateRole(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateMemberRoleSchema))
    dto: UpdateMemberRoleDto,
  ) {
    return this.members.updateRole(auth, orgId, id, dto.roleId);
  }

  @Patch(':id/status')
  @RequirePermission(PERMISSIONS.MEMBERS_UPDATE)
  setStatus(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(setMemberStatusSchema)) dto: SetMemberStatusDto,
  ) {
    return this.members.setStatus(auth, orgId, id, dto.status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.MEMBERS_REMOVE)
  remove(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.members.remove(auth, orgId, id);
  }
}
