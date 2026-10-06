import "dotenv/config";
import type { Config } from 'drizzle-kit'


export default {
  schema: "./database/drizzle/schemas",
  out: "./database/drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
} satisfies Config