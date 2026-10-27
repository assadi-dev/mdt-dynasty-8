import "dotenv/config"
import type { Config } from "drizzle-kit"

export default {
  // Le barrel seulement, pas le dossier : drizzle-kit lirait aussi chaque fichier, donc chaque vue deux fois
  // (« duplicated view name »). Le barrel exporte tous les schémas.
  schema: "./database/drizzle/schemas/index.ts",
  out: "./database/drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
} satisfies Config
