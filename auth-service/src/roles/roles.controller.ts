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
  Post,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator';
import { CurrentOrg } from '../auth/decorators/current-org.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PERMISSIONS } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { createRoleSchema, updateRoleSchema } from './roles.schemas';
import type { CreateRoleDto, UpdateRoleDto } from './roles.schemas';
import { RolesService } from './roles.service';

@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @RequirePermission(PERMISSIONS.ROLES_READ)
  list(@CurrentOrg() orgId: string) {
    return this.roles.list(orgId);
  }

  @Post()
  @RequirePermission(PERMISSIONS.ROLES_MANAGE)
  create(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Body(new ZodValidationPipe(createRoleSchema)) dto: CreateRoleDto,
  ) {
    return this.roles.create(auth, orgId, dto);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.ROLES_MANAGE)
  update(
    @CurrentAuth() auth: AuthContext,
    @CurrentOrg() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateRoleSchema)) dto: UpdateRoleDto,
  ) {
    return this.roles.update(auth, orgId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.ROLES_MANAGE)
  remove(@CurrentOrg() orgId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.roles.remove(orgId, id);
  }
}