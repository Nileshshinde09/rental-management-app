import { createParamDecorator, ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth.types';

export const CurrentOrg = createParamDecorator((_d: unknown, ctx: ExecutionContext): string => {
  const orgId = ctx.switchToHttp().getRequest<AuthenticatedRequest>().auth.activeOrganizationId;
  if (!orgId) throw new ForbiddenException('Select an organization first');
  return orgId;
});