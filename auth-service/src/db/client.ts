import { drizzle } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

import { relations } from './relations';

export const createDrizzle = (client: Pool) => {
  return drizzle({
    client,
    relations,
  });
};

export type DrizzleDB = ReturnType<typeof createDrizzle>;
