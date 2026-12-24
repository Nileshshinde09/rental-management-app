import { z } from 'zod';

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
});
export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8).max(128),
});

export type ForgotPasswordDto = z.output<typeof forgotPasswordSchema>;
export type ResetPasswordDto = z.output<typeof resetPasswordSchema>;