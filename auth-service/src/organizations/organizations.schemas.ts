import { z } from 'zod';

const nameSchema = z.string().trim().min(2).max(100);
const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(50)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

export const createOrganizationSchema = z.object({ name: nameSchema, slug: slugSchema });

export const updateOrganizationSchema = z
  .object({ name: nameSchema, slug: slugSchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field must be provided' });

export type CreateOrganizationDto = z.output<typeof createOrganizationSchema>;
export type UpdateOrganizationDto = z.output<typeof updateOrganizationSchema>;