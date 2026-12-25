import { z } from 'zod';

export const DRIZZLE = Symbol('DRIZZLE');
export const PG_POOL = Symbol('PG_POOL');
export enum AuthStrategy {
  CREDENTIALS = 'credentials',
  GOOGLE = 'google',
  META = 'meta',
}

// Values array derived from the enum — single source of truth
export const AUTH_STRATEGIES = Object.values(AuthStrategy) as [
  AuthStrategy,
  ...AuthStrategy[],
];
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z
      .string()
      .min(1)
      .refine(
        (v) => v.startsWith('postgres://') || v.startsWith('postgresql://'),
        {
          message: 'must be a postgres connection string',
        },
      ),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
    DB_SSL: z.enum(['true', 'false']).default('false'),
    // comma-separated list, e.g. "https://app.example.com,https://admin.example.com"
    CORS_ORIGINS: z.string().default(''),
    // number of reverse proxies in front of the app (0 = none)
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    APP_URL: z.url().default('http://localhost:3000'),
    SMTP_URL: z.string().optional(), // e.g. smtps://user:pass@smtp.example.com:465
    MAIL_FROM: z.string().default('Tenancy <no-reply@localhost>'),
    AUTH_STRATEGY: z
      .string()
      .default(AUTH_STRATEGIES.join(','))
      .transform((v) => v.split(',').map((s) => s.trim()))
      .pipe(z.array(z.enum(AUTH_STRATEGIES)).nonempty()),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.SMTP_URL) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMTP_URL'],
        message: 'required in production',
      });
    }
  });

export type Env = z.output<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}
