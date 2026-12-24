import { Controller, Get } from '@nestjs/common';
import { PERMISSIONS } from './permissions.constants';
import { PermissionsService } from './permissions.service';
import { RequirePermission } from './require-permission.decorator';

@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissions: PermissionsService) {}

  @Get()
  @RequirePermission(PERMISSIONS.ROLES_READ)
  list() {
    return this.permissions.list();
  }
}