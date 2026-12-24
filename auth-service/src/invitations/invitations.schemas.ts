import { z } from 'zod';

export const sendInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  roleId: z.uuid(),
});
export const acceptInvitationSchema = z.object({ invitationId: z.uuid() });

export type SendInvitationDto = z.output<typeof sendInvitationSchema>;
export type AcceptInvitationDto = z.output<typeof acceptInvitationSchema>;