import { z } from 'zod';

const nameSchema = z.string().trim().min(2).max(50);
const descriptionSchema = z.string().trim().max(255);
const keysSchema = z.array(z.string().min(1).max(100)).max(100);

export const createRoleSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.optional(),
  permissionKeys: keysSchema.default([]),
});

export const updateRoleSchema = z
  .object({ name: nameSchema, description: descriptionSchema, permissionKeys: keysSchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field must be provided' });

export type CreateRoleDto = z.output<typeof createRoleSchema>;
export type UpdateRoleDto = z.output<typeof updateRoleSchema>;