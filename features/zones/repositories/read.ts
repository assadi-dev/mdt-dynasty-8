import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNull,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { zones } from "@/db/schemas"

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

export const ZonesReadRepositoriesImpl: IZonesReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(zones)
      .where(and(eq(zones.id, id), notDeleted))
      .limit(1)
    return row ?? null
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
        .select()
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

  async findAllNames() {
    // Sans `notDeleted` : le nom d'une zone supprimée reste connu.
    const rows = await db.select({ name: zones.name }).from(zones)
    return rows.map(({ name }) => name)
  },
}
