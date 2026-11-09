import { isNull, sql } from "drizzle-orm"
import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// Zone de Los Santos (« Vinewood », « Port », « Sandy Shores »…) : un secteur géographique
// auquel on pourra rattacher des biens ou des employés. Supprimée en douce (`deletedAt`) pour que
// ce qui la référencera reste lisible.
export const zones = pgTable(
  "zones",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    description: text("description"),
    ...timestamps,
  },
  // Nom unique parmi les zones non supprimées, casse ignorée : une zone supprimée libère son nom.
  (table) => [
    uniqueIndex("zones_name_active_idx")
      .on(sql`lower(${table.name})`)
      .where(isNull(table.deletedAt)),
  ]
)

export type ZonesSqlInfer = typeof zones.$inferSelect
export type ZonesSqlInsert = typeof zones.$inferInsert
