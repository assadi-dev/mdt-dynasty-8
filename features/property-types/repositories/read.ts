import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNull,
  max,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { propertyTypes } from "@/db/schemas"

import type { ListPropertyTypesQuery } from "../dto/schema"
import type { IPropertyTypesReadRepository } from "../entities/repository"

// Les types supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(propertyTypes.deletedAt)

const SORT_COLUMNS = {
  position: propertyTypes.position,
  name: propertyTypes.name,
  createdAt: propertyTypes.createdAt,
  updatedAt: propertyTypes.updatedAt,
} satisfies Record<ListPropertyTypesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom, dans n'importe quel ordre : « sud prestige » et
// « prestige sud » trouvent le même type.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => ilike(propertyTypes.name, `%${escapeLike(term)}%`))
  )
}

export const PropertyTypesReadRepositoriesImpl: IPropertyTypesReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(propertyTypes)
      .where(and(eq(propertyTypes.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByName(name) {
    // Même expression que l'index unique `property_types_name_active_idx`.
    const [row] = await db
      .select()
      .from(propertyTypes)
      .where(
        and(sql`lower(${propertyTypes.name}) = lower(${name})`, notDeleted)
      )
      .limit(1)
    return row ?? null
  },

  async findPage(query) {
    const where = and(
      notDeleted,
      searchFilter(query.search),
      query.isVisible === undefined
        ? undefined
        : eq(propertyTypes.isVisible, query.isVisible)
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(propertyTypes)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(direction(SORT_COLUMNS[query.orderBy]), asc(propertyTypes.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(propertyTypes).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },

  async findVisible() {
    return db
      .select()
      .from(propertyTypes)
      .where(and(notDeleted, eq(propertyTypes.isVisible, true)))
      .orderBy(
        asc(propertyTypes.position),
        asc(propertyTypes.name),
        asc(propertyTypes.id)
      )
  },

  async lastPosition() {
    const [row] = await db
      .select({ last: max(propertyTypes.position) })
      .from(propertyTypes)
      .where(notDeleted)
    return row?.last ?? 0
  },

  async hasAny() {
    // Sans `notDeleted` : une ligne supprimée compte, la table a déjà été remplie.
    const [row] = await db
      .select({ id: propertyTypes.id })
      .from(propertyTypes)
      .limit(1)
    return row !== undefined
  },
}
