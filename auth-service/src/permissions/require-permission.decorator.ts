import { SetMetadata } from '@nestjs/common';
import type { PermissionKey } from './permissions.constants';

export const REQUIRE_PERMISSION_KEY = 'requirePermission';
export const RequirePermission = (...keys: PermissionKey[]) =>
  SetMetadata(REQUIRE_PERMISSION_KEY, keys);