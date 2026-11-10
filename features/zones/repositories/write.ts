import { and, eq, inArray, isNull, sql } from "drizzle-orm"

import { db } from "@/db"
import { employeeZones, zones } from "@/db/schemas"

import type { IZonesWriteRepository } from "../entities/repository"

const notDeleted = isNull(zones.deletedAt)

// Aucune marge (type de transaction non supprimé) n'a la zone pour secteur. Les identifiants sont écrits
// qualifiés à la main : dans un UPDATE, Drizzle écrit `"id"` sans nom de table, et la sous-requête le prendrait
// pour celui de `transaction_types`.
const noTransactionType = sql`not exists (
  select 1 from "transaction_types"
  where "transaction_types"."zone_id" = "zones"."id" and "transaction_types"."deleted_at" is null
)`

// Suppression douce des zones `ids`, celles déjà supprimées et celles qu'une marge utilise exclues (la garde est
// dans la requête : une marge créée entre la vérification du service et ici ne se retrouve pas sans secteur).
// Dans la même transaction SQL, les zones supprimées sont retirées de l'affectation des employés : leurs fiches
// n'ont plus ce secteur (4ᵉ exception du §0 de `convention-code-metier.md`, décidée le 10/11/2026). Renvoie les
// ids supprimés.
async function softDelete(ids: string[]) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(zones)
      .set({ deletedAt: new Date() })
      .where(and(inArray(zones.id, ids), notDeleted, noTransactionType))
      .returning({ id: zones.id })
    const deleted = rows.map((row) => row.id)
    if (deleted.length > 0) {
      await tx
        .delete(employeeZones)
        .where(inArray(employeeZones.zoneId, deleted))
    }
    return deleted
  })
}

export const ZonesWriteRepositoriesImpl: IZonesWriteRepository = {
  async create(data) {
    const [row] = await db.insert(zones).values(data).returning()
    return row
  },

  async createMany(data) {
    return db.insert(zones).values(data).returning()
  },

  async update(id, data) {
    const [row] = await db
      .update(zones)
      .set(data)
      .where(and(eq(zones.id, id), notDeleted))
      .returning()
    return row ?? null
  },

  async delete(id) {
    return (await softDelete([id])).length > 0
  },

  async deleteMany(ids) {
    return softDelete(ids)
  },
}
