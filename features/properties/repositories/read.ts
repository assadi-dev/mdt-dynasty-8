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
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { properties, propertyTypes } from "@/db/schemas"

import type { ListPropertiesQuery } from "../dto/schema"
import type { IPropertiesReadRepository } from "../entities/repository"

// Les biens supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(properties.deletedAt)

const SORT_COLUMNS = {
  name: properties.name,
  rentalPrice: properties.rentalPrice,
  salePrice: properties.salePrice,
  createdAt: properties.createdAt,
  updatedAt: properties.updatedAt,
} satisfies Record<ListPropertiesQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom, l'accroche ou l'adresse, dans n'importe quel ordre :
// « vespucci villa » et « villa vespucci » trouvent le même bien.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(
        ilike(properties.name, pattern),
        ilike(properties.tagline, pattern),
        ilike(properties.address, pattern)
      )
    })
  )
}

export const PropertiesReadRepositoriesImpl: IPropertiesReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(properties)
      .where(and(eq(properties.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    return db
      .select()
      .from(properties)
      .where(and(inArray(properties.id, ids), notDeleted))
  },

  async findOnlineOptions() {
    return (
      db
        .select({
          id: properties.id,
          name: properties.name,
          typeId: properties.typeId,
          commercialMode: properties.commercialMode,
          rentalPrice: properties.rentalPrice,
          salePrice: properties.salePrice,
          isAvailable: properties.isAvailable,
          typeName: propertyTypes.name,
        })
        .from(properties)
        // Un bien peut n'avoir aucun type (jointure gauche : il reste dans la liste, `typeName` est alors `null`), et les
        // biens d'un type supprimé en douce restent lisibles : pas de filtre sur `deletedAt` du type.
        .leftJoin(propertyTypes, eq(propertyTypes.id, properties.typeId))
        .where(and(notDeleted, eq(properties.isOnline, true)))
        // Les types par nom (`id` départage deux types qui portent le même nom, l'un supprimé en douce), les biens sans
        // type en dernier (`NULL` se range après les valeurs en tri croissant) ; puis les biens de chacun dans l'ordre de
        // leur création.
        .orderBy(
          asc(propertyTypes.name),
          asc(propertyTypes.id),
          asc(properties.createdAt),
          asc(properties.id)
        )
    )
  },

  async findPage(query) {
    const where = and(
      notDeleted,
      searchFilter(query.search),
      query.typeId ? eq(properties.typeId, query.typeId) : undefined,
      query.categoryId
        ? eq(properties.categoryId, query.categoryId)
        : undefined,
      query.commercialMode
        ? eq(properties.commercialMode, query.commercialMode)
        : undefined,
      query.isOnline === undefined
        ? undefined
        : eq(properties.isOnline, query.isOnline),
      query.isAvailable === undefined
        ? undefined
        : eq(properties.isAvailable, query.isAvailable)
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(properties)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(direction(SORT_COLUMNS[query.orderBy]), asc(properties.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(properties).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
