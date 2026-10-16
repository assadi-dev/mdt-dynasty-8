import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "./schemas"

// Réutilise le pool entre les rechargements à chaud en dev pour ne pas
// ouvrir une nouvelle série de connexions à chaque modification.
const globalForDb = globalThis as unknown as { pgPool?: Pool }

const pool =
  globalForDb.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL })

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool

// Seuls `features/*/repositories/{read,write}.ts` ont le droit d'importer `@/db`.
export const db = drizzle({ client: pool, schema })
