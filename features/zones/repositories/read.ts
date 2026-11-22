import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNull,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { employees, employeeZones, transactionTypes, zones } from "@/db/schemas"

import type { ListZonesQuery } from "../dto/schema"
import type { IZonesReadRepository } from "../entities/repository"

// Les zones supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(zones.deletedAt)

const SORT_COLUMNS = {
  name: zones.name,
  createdAt: zones.createdAt,
  updatedAt: zones.updatedAt,
} satisfies Record<ListZonesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom ou dans la description, dans n'importe quel ordre :
// « port sud » et « sud port » trouvent la même zone.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(ilike(zones.name, pattern), ilike(zones.description, pattern))
    })
  )
}

// Le nombre de marges non supprimées de la zone, calculé ligne par ligne (une sous-requête corrélée : la liste
// est courte). Les identifiants sont écrits qualifiés à la main : dans une requête à une seule table, Drizzle
// écrit `"id"` sans nom de table, et dans la sous-requête il désignerait l'id de `transaction_types` (le
// compte serait toujours zéro).
const transactionTypeCount = sql<number>`(
  select count(*)::int from "transaction_types"
  where "transaction_types"."zone_id" = "zones"."id" and "transaction_types"."deleted_at" is null
)`

export const ZonesReadRepositoriesImpl: IZonesReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(zones)
      .where(and(eq(zones.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    return db
      .select()
      .from(zones)
      .where(and(inArray(zones.id, ids), notDeleted))
  },

  async findByName(name) {
    // Même expression que l'index unique `zones_name_active_idx`.
    const [row] = await db
      .select()
      .from(zones)
      .where(and(sql`lower(${zones.name}) = lower(${name})`, notDeleted))
      .limit(1)
    return row ?? null
  },

  async findPage(query) {
    const where = and(notDeleted, searchFilter(query.search))
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({ ...getTableColumns(zones), transactionTypeCount })
        .from(zones)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(direction(SORT_COLUMNS[query.orderBy]), asc(zones.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(zones).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },

  async countTransactionTypes(zoneIds) {
    if (zoneIds.length === 0) return new Map()
    const rows = await db
      .select({ zoneId: transactionTypes.zoneId, total: count() })
      .from(transactionTypes)
      .where(
        and(
          inArray(transactionTypes.zoneId, zoneIds),
          isNull(transactionTypes.deletedAt)
        )
      )
      .groupBy(transactionTypes.zoneId)
    return new Map(
      rows.flatMap(({ zoneId, total }) => (zoneId ? [[zoneId, total]] : []))
    )
  },

  async countEmployees(zoneIds) {
    if (zoneIds.length === 0) return new Map()
    const rows = await db
      .select({ zoneId: employeeZones.zoneId, total: count() })
      .from(employeeZones)
      .innerJoin(employees, eq(employees.id, employeeZones.employeeId))
      .where(
        and(inArray(employeeZones.zoneId, zoneIds), isNull(employees.deletedAt))
      )
      .groupBy(employeeZones.zoneId)
    return new Map(rows.map(({ zoneId, total }) => [zoneId, total]))
  },

  async findAllNames() {
    // Sans `notDeleted` : le nom d'une zone supprimée reste connu.
    const rows = await db.select({ name: zones.name }).from(zones)
    return rows.map(({ name }) => name)
  },
}
