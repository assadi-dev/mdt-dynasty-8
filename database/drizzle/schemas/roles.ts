import { isNull } from "drizzle-orm"
import {
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { timestamps } from "../utils/timestamps"

// system  = Admin : seul rôle système, toutes les permissions, au-dessus de tout.
// default = Patron, Employé : seedés, modifiables/supprimables uniquement par l'Admin.
// custom  = rôles créés depuis le back-office.
export const roleKind = pgEnum("role_kind", ["system", "default", "custom"])

export const roles = pgTable(
  "roles",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // 0 = rang le plus haut. Un membre ne gère que les rôles de rang strictement
    // inférieur (nombre plus grand). Le rang trie aussi le trombinoscope.
    rank: integer("rank").notNull(),
    kind: roleKind("kind").notNull().default("custom"),
    ...timestamps,
  },
  // Unicité limitée aux rôles non supprimés : un rôle supprimé libère son nom et son rang.
  (table) => [
    uniqueIndex("roles_name_active_idx")
      .on(table.name)
      .where(isNull(table.deletedAt)),
    uniqueIndex("roles_rank_active_idx")
      .on(table.rank)
      .where(isNull(table.deletedAt)),
  ]
)

// Clés `resource:action` du catalogue défini dans `features/roles/entities/permissions.ts`.
// Le rôle système n'a pas de lignes ici : il reçoit tout le catalogue par construction.
export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: text("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permission] })]
)

export type RolesSqlInfer = typeof roles.$inferSelect
export type RolesSqlInsert = typeof roles.$inferInsert
export type RolePermissionsSqlInfer = typeof rolePermissions.$inferSelect
export type RolePermissionsSqlInsert = typeof rolePermissions.$inferInsert
