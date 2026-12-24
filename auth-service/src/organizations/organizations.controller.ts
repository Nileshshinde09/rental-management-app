import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PERMISSIONS } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { createOrganizationSchema, updateOrganizationSchema } from './organizations.schemas';
import type { CreateOrganizationDto, UpdateOrganizationDto } from './organizations.schemas';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  // Any signed-in user can create an organization. They become its owner.
  @Post()
  create(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(createOrganizationSchema)) dto: CreateOrganizationDto,
  ) {
    return this.organizations.create(auth, dto);
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.ORGANIZATION_UPDATE)
  update(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateOrganizationSchema)) dto: UpdateOrganizationDto,
  ) {
    this.assertActive(auth, id);
    return this.organizations.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(PERMISSIONS.ORGANIZATION_DELETE)
  remove(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    this.assertActive(auth, id);
    return this.organizations.remove(id);
  }

  // The permission check ran against the active org, so the target must be that org
  private assertActive(auth: AuthContext, id: string) {
    if (auth.activeOrganizationId !== id) {
      throw new ForbiddenException('Switch to this organization first');
    }
  }
}