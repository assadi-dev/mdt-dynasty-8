import {
  and,
  asc,
  count,
  desc,
  eq,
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
import { taxes } from "@/db/schemas"

import type { ListTaxesQuery } from "../dto/schema"
import type { ITaxesReadRepository } from "../entities/repository"

// Les taxes supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(taxes.deletedAt)

const SORT_COLUMNS = {
  name: taxes.name,
  type: taxes.type,
  value: taxes.value,
  createdAt: taxes.createdAt,
  updatedAt: taxes.updatedAt,
} satisfies Record<ListTaxesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom ou dans la description, dans n'importe quel ordre :
// « taxe vente » et « vente taxe » trouvent la même taxe.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(ilike(taxes.name, pattern), ilike(taxes.description, pattern))
    })
  )
}

export const TaxesReadRepositoriesImpl: ITaxesReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(taxes)
      .where(and(eq(taxes.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    return db
      .select()
      .from(taxes)
      .where(and(inArray(taxes.id, ids), notDeleted))
  },

  async findByName(name) {
    // Même expression que l'index unique `taxes_name_active_idx`.
    const [row] = await db
      .select()
      .from(taxes)
      .where(and(sql`lower(${taxes.name}) = lower(${name})`, notDeleted))
      .limit(1)
    return row ?? null
  },

  async findPage(query) {
    const where = and(
      notDeleted,
      searchFilter(query.search),
      query.type ? eq(taxes.type, query.type) : undefined
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(taxes)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(direction(SORT_COLUMNS[query.orderBy]), asc(taxes.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(taxes).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
