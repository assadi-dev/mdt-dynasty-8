import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  ne,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { properties, propertyCategories, propertyTypes } from "@/db/schemas"
import { hasActivePropertyPhoto } from "@/db/utils/property-photos"

import type {
  ListCatalogPropertiesQuery,
  ListPropertiesQuery,
} from "../dto/schema"
import type { IPropertiesReadRepository } from "../entities/repository"

// Les biens supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(properties.deletedAt)

// Un bien **catalogué** (visible dans le catalogue public) : non supprimé, en ligne, avec au moins une photo active, sa
// couverture. La règle des biens d'exception et de la Galerie (un bien sans photo n'y figure pas), posée ici en SQL pour
// que la pagination et les totaux la respectent.
const catalogued = and(
  notDeleted,
  eq(properties.isOnline, true),
  hasActivePropertyPhoto(properties.id)
)

const CATALOG_SORT_COLUMNS = {
  name: properties.name,
  createdAt: properties.createdAt,
} satisfies Record<ListCatalogPropertiesQuery["orderBy"], AnyColumn>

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

  async findReferenceNames(typeIds, categoryIds) {
    const [types, categories] = await Promise.all([
      typeIds.length === 0
        ? []
        : db
            .select({ id: propertyTypes.id, name: propertyTypes.name })
            .from(propertyTypes)
            .where(inArray(propertyTypes.id, typeIds)),
      categoryIds.length === 0
        ? []
        : db
            .select({
              id: propertyCategories.id,
              name: propertyCategories.name,
            })
            .from(propertyCategories)
            .where(inArray(propertyCategories.id, categoryIds)),
    ])
    return { types, categories }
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
  async findCatalogPage(query) {
    const where = and(
      catalogued,
      searchFilter(query.search),
      query.typeId ? eq(properties.typeId, query.typeId) : undefined,
      query.categoryId
        ? eq(properties.categoryId, query.categoryId)
        : undefined,
      query.isAvailable === undefined
        ? undefined
        : eq(properties.isAvailable, query.isAvailable)
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [counts]] = await Promise.all([
      db
        .select({
          id: properties.id,
          name: properties.name,
          isAvailable: properties.isAvailable,
        })
        .from(properties)
        .where(where)
        // `id` départage les ex æquo : sans lui, un bien peut passer d'une page à l'autre (ou s'y montrer deux fois au
        // défilement infini).
        .orderBy(
          direction(CATALOG_SORT_COLUMNS[query.orderBy]),
          asc(properties.id)
        )
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      // Les deux totaux en une seule lecture, avec le même `where` que la page.
      db
        .select({
          total: count(),
          availableTotal:
            sql<number>`count(*) filter (where ${properties.isAvailable})`.mapWith(
              Number
            ),
        })
        .from(properties)
        .where(where),
    ])
    return {
      rows,
      total: counts?.total ?? 0,
      availableTotal: counts?.availableTotal ?? 0,
    }
  },

  async findCatalogDetail(id) {
    const [row] = await db
      .select({
        id: properties.id,
        name: properties.name,
        tagline: properties.tagline,
        address: properties.address,
        description: properties.description,
        isAvailable: properties.isAvailable,
        mapView: properties.mapView,
        commercialMode: properties.commercialMode,
        rentalPrice: properties.rentalPrice,
        salePrice: properties.salePrice,
        chestType: properties.chestType,
        chestCapacity: properties.chestCapacity,
        isFurnished: properties.isFurnished,
        typeName: propertyTypes.name,
        categoryName: propertyCategories.name,
      })
      .from(properties)
      // Jointures gauches : un type ou une catégorie masqués (`isVisible`) ou supprimés ne sont pas nommés (`null`), mais
      // le bien reste lisible — les listes publiques des types et des catégories ne les montrent pas non plus.
      .leftJoin(
        propertyTypes,
        and(
          eq(propertyTypes.id, properties.typeId),
          eq(propertyTypes.isVisible, true),
          isNull(propertyTypes.deletedAt)
        )
      )
      .leftJoin(
        propertyCategories,
        and(
          eq(propertyCategories.id, properties.categoryId),
          eq(propertyCategories.isVisible, true),
          isNull(propertyCategories.deletedAt)
        )
      )
      // La règle « bien catalogué » du catalogue, la même condition SQL (`catalogued`).
      .where(and(eq(properties.id, id), catalogued))
      .limit(1)
    return row ?? null
  },

  async findCatalogReference(id) {
    const [row] = await db
      .select({
        id: properties.id,
        typeId: properties.typeId,
        categoryId: properties.categoryId,
      })
      .from(properties)
      .where(and(eq(properties.id, id), catalogued))
      .limit(1)
    return row ?? null
  },

  async findCatalogSimilar(reference, limit) {
    const sameCategory = eq(properties.categoryId, reference.categoryId)
    // Un bien sans type n'est « du même type » que d'aucun autre : `type_id = NULL` ne serait jamais vrai, on ne pose pas
    // la condition.
    const sameType = reference.typeId
      ? eq(properties.typeId, reference.typeId)
      : undefined

    // La proximité : 2 si la catégorie et le type sont communs, 1 si l'un des deux l'est.
    const proximity = sql<number>`(case when ${sameCategory} then 1 else 0 end) + ${
      sameType ? sql`(case when ${sameType} then 1 else 0 end)` : sql`0`
    }`

    return (
      db
        .select({
          id: properties.id,
          name: properties.name,
          isAvailable: properties.isAvailable,
        })
        .from(properties)
        .where(
          and(
            // Les biens en ligne (disponibles ou non), la même règle que le catalogue.
            catalogued,
            // Jamais le bien lui-même.
            ne(properties.id, reference.id),
            // La catégorie **ou** le type, aucun autre critère.
            or(sameCategory, sameType)
          )
        )
        // `id` départage les ex æquo : la liste ne change pas d'une lecture à l'autre.
        .orderBy(
          desc(proximity),
          desc(properties.createdAt),
          asc(properties.id)
        )
        .limit(limit)
    )
  },
}
