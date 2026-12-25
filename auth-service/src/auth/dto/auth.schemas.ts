import { z } from 'zod';
import { AUTH_STRATEGIES, AuthStrategy } from 'src/common/config';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(128),
  strategy: z.enum(AUTH_STRATEGIES).default(AuthStrategy.CREDENTIALS),
});

export const switchOrganizationSchema = z.object({
  organizationId: z.uuid(),
});

export type LoginDto = z.output<typeof loginSchema>;
export type SwitchOrganizationDto = z.output<typeof switchOrganizationSchema>;
