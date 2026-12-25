import { configDotenv } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
configDotenv();
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
