import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { propertyCategories } from "@/db/schemas"

import type { ListPropertyCategoriesQuery } from "../dto/schema"
import type { IPropertyCategoriesReadRepository } from "../entities/repository"

// Les catégories supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(propertyCategories.deletedAt)

const SORT_COLUMNS = {
  name: propertyCategories.name,
  createdAt: propertyCategories.createdAt,
  updatedAt: propertyCategories.updatedAt,
} satisfies Record<ListPropertyCategoriesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom, dans n'importe quel ordre.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) =>
      ilike(propertyCategories.name, `%${escapeLike(term)}%`)
    )
  )
}

export const PropertyCategoriesReadRepositoriesImpl: IPropertyCategoriesReadRepository =
  {
    async findById(id) {
      const [row] = await db
        .select()
        .from(propertyCategories)
        .where(and(eq(propertyCategories.id, id), notDeleted))
        .limit(1)
      return row ?? null
    },

    async findByIds(ids) {
      if (ids.length === 0) return []
      return db
        .select()
        .from(propertyCategories)
        .where(and(inArray(propertyCategories.id, ids), notDeleted))
    },

    async findByName(name) {
      // Même expression que l'index unique `property_categories_name_active_idx`.
      const [row] = await db
        .select()
        .from(propertyCategories)
        .where(
          and(
            sql`lower(${propertyCategories.name}) = lower(${name})`,
            notDeleted
          )
        )
        .limit(1)
      return row ?? null
    },

    async findPage(query) {
      const where = and(notDeleted, searchFilter(query.search))
      const direction = query.orderDirection === "asc" ? asc : desc
      const [rows, [{ total }]] = await Promise.all([
        db
          .select()
          .from(propertyCategories)
          .where(where)
          // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
          .orderBy(
            direction(SORT_COLUMNS[query.orderBy]),
            asc(propertyCategories.id)
          )
          .limit(query.pageSize)
          .offset((query.page - 1) * query.pageSize),
        db.select({ total: count() }).from(propertyCategories).where(where),
      ])
      return { rows, total, totalPage: toPageCount(total, query.pageSize) }
    },

    async findVisible() {
      return db
        .select()
        .from(propertyCategories)
        .where(and(notDeleted, eq(propertyCategories.isVisible, true)))
        .orderBy(asc(propertyCategories.name), asc(propertyCategories.id))
    },

    async findAllNames() {
      // Sans `notDeleted` : le nom d'une catégorie supprimée reste connu.
      const rows = await db
        .select({ name: propertyCategories.name })
        .from(propertyCategories)
      return rows.map(({ name }) => name)
    },
  }
