import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(128),
});

export const switchOrganizationSchema = z.object({
  organizationId: z.uuid(),
});

export type LoginDto = z.output<typeof loginSchema>;
export type SwitchOrganizationDto = z.output<typeof switchOrganizationSchema>;
