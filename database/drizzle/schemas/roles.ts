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
// default = Patron, Manageur, Employé : seedés, gérés selon le rang comme les rôles custom (nom intouchable).
// custom  = rôles créés depuis le back-office.
export const roleKind = pgEnum("role_kind", ["system", "default", "custom"])

export const roles = pgTable(
  "roles",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // Niveau hiérarchique (le « rang »), 0 = le plus haut. Un membre ne gère que les rôles de
    // niveau strictement inférieur (nombre plus grand). Le niveau trie aussi le trombinoscope.
    level: integer("level").notNull(),
    kind: roleKind("kind").notNull().default("custom"),
    ...timestamps,
  },
  // Unicité limitée aux rôles non supprimés : un rôle supprimé libère son nom et son niveau.
  (table) => [
    uniqueIndex("roles_name_active_idx")
      .on(table.name)
      .where(isNull(table.deletedAt)),
    uniqueIndex("roles_level_active_idx")
      .on(table.level)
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
