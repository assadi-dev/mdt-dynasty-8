import { and, eq, gt, gte, isNull, like, lt, sql } from "drizzle-orm"

import { db } from "@/db"
import { rolePermissions, roles, user } from "@/db/schemas"

import type { IRolesWriteRepository } from "../entities/repository"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Décale d'un cran (`delta`) le rang de tous les rôles non supprimés dont le rang est `from` ou
// plus. Le rang est unique parmi eux (index partiel) et Postgres le contrôle ligne par ligne : un
// seul `level + 1` peut donc heurter la ligne voisine. On passe par des valeurs négatives, que
// aucun rôle ne porte : `-level - 1` d'abord, puis la valeur finale.
async function shiftLevels(tx: Transaction, from: number, delta: 1 | -1) {
  const active = isNull(roles.deletedAt)
  await tx
    .update(roles)
    .set({ level: sql`-${roles.level} - 1` })
    .where(
      and(active, delta === 1 ? gte(roles.level, from) : gt(roles.level, from))
    )
  await tx
    .update(roles)
    .set({ level: sql`-${roles.level} - 1 + ${delta}` })
    .where(and(active, lt(roles.level, 0)))
}

async function replacePermissions(
  tx: Transaction,
  roleId: string,
  permissions: string[]
) {
  await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId))
  if (permissions.length > 0) {
    await tx
      .insert(rolePermissions)
      .values(permissions.map((permission) => ({ roleId, permission })))
  }
}

export const RolesWriteRepositoriesImpl: IRolesWriteRepository = {
  async create(data, permissions) {
    return db.transaction(async (tx) => {
      // Le rang est unique : on fait de la place (sans effet quand il est libre, comme sur une base
      // vierge) pour que le seed puisse insérer un rôle par défaut au milieu d'une base existante.
      await shiftLevels(tx, data.level, 1)
      const [role] = await tx.insert(roles).values(data).returning()
      if (permissions.length > 0) {
        await tx
          .insert(rolePermissions)
          .values(
            permissions.map((permission) => ({ roleId: role.id, permission }))
          )
      }
      return role
    })
  },

  async createAtLevel(data, permissions) {
    return db.transaction(async (tx) => {
      await shiftLevels(tx, data.level, 1)
      const [role] = await tx
        .insert(roles)
        .values({ ...data, kind: "custom" })
        .returning()
      await replacePermissions(tx, role.id, permissions)
      return role
    })
  },

  async update(id, data, permissions) {
    return db.transaction(async (tx) => {
      const [role] = await tx
        .update(roles)
        // `updatedAt` suit même quand seules les permissions changent.
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(roles.id, id), isNull(roles.deletedAt)))
        .returning()
      if (!role) return null
      if (permissions) await replacePermissions(tx, id, permissions)
      return role
    })
  },

  async remove(id, reassignToId) {
    return db.transaction(async (tx) => {
      const [role] = await tx
        .update(roles)
        .set({ deletedAt: new Date() })
        .where(and(eq(roles.id, id), isNull(roles.deletedAt)))
        .returning()
      if (!role) return false
      // Le compte garde une clé étrangère vers le rôle (`restrict`) : on le déplace, archivés compris.
      if (reassignToId) {
        await tx
          .update(user)
          .set({ roleId: reassignToId })
          .where(eq(user.roleId, id))
      }
      // Le rôle supprimé a quitté l'index d'unicité : on referme le trou qu'il laisse.
      await shiftLevels(tx, role.level, -1)
      return true
    })
  },

  async addPermissions(roleId, permissions) {
    if (permissions.length === 0) return
    await db
      .insert(rolePermissions)
      .values(permissions.map((permission) => ({ roleId, permission })))
      .onConflictDoNothing()
  },

  async renameResource(from, to) {
    return db.transaction(async (tx) => {
      // Les noms de ressource du catalogue sont en kebab-case : aucun joker `%` ni `_` à échapper.
      const prefix = `${from}:`
      const legacy = like(rolePermissions.permission, `${prefix}%`)
      const rows = await tx.select().from(rolePermissions).where(legacy)
      if (rows.length === 0) return 0
      // Un rôle qui a déjà la nouvelle clé la garde : le conflit sur (rôle, clé) est ignoré.
      await tx
        .insert(rolePermissions)
        .values(
          rows.map(({ roleId, permission }) => ({
            roleId,
            permission: `${to}:${permission.slice(prefix.length)}`,
          }))
        )
        .onConflictDoNothing()
      await tx.delete(rolePermissions).where(legacy)
      return rows.length
    })
  },
}
