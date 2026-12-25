import { AUTH_STRATEGIES, AuthStrategy } from 'src/common/config';
import { z } from 'zod';

// trims, lowercases, then validates, so "  A@X.com " becomes "a@x.com"
const emailSchema = z.string().trim().toLowerCase().max(255).pipe(z.email());

export const createUserSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1).max(255),
  password: z.string().min(8).max(128),
  strategy: z.enum(AUTH_STRATEGIES).default(AuthStrategy.CREDENTIALS),
});

export const updateUserSchema = z
  .object({
    email: emailSchema,
    name: z.string().trim().min(1).max(255),
    password: z.string().min(8).max(128),
    isActive: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'At least one field must be provided',
  });

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
});
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different',
  });

export type UpdateProfileDto = z.output<typeof updateProfileSchema>;
export type ChangePasswordDto = z.output<typeof changePasswordSchema>;
export type CreateUserDto = z.output<typeof createUserSchema>;
export type UpdateUserDto = z.output<typeof updateUserSchema>;
export type ListUsersQuery = z.output<typeof listUsersQuerySchema>;
