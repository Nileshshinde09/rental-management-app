import { z } from 'zod';

export const updateMemberRoleSchema = z.object({ roleId: z.uuid() });
export const setMemberStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export type UpdateMemberRoleDto = z.output<typeof updateMemberRoleSchema>;
export type SetMemberStatusDto = z.output<typeof setMemberStatusSchema>;
