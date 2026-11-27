import { and, asc, desc, ilike, or, type SQL } from "drizzle-orm"

import type {
  CollectionConfig,
  CollectionQuery,
  PaginationsServices,
  SearchableColumn,
} from "./entities/services"

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans l'une des colonnes, dans n'importe quel ordre : « dupont
// jean » et « jean dupont » trouvent la même ligne.
function searchFactory(
  search: string,
  columns: SearchableColumn[]
): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0 || columns.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(
        ...columns.map((column) =>
          typeof column === "function"
            ? column(pattern)
            : ilike(column, pattern)
        )
      )
    })
  )
}

// Un filtre absent (`undefined`) ne s'applique pas ; `false` est une vraie valeur.
function filtersFactory<TQuery extends CollectionQuery>(
  query: TQuery,
  filters: CollectionConfig<TQuery>["filters"]
): SQL[] {
  const values = query as Record<string, unknown>
  return Object.entries(filters).flatMap(([field, toCondition]) => {
    const value = values[field]
    return value === undefined
      ? []
      : [(toCondition as (value: unknown) => SQL)(value)]
  })
}

// `tieBreaker` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
function orderByFactory<TQuery extends CollectionQuery>(
  query: TQuery,
  config: CollectionConfig<TQuery>
): SQL[] {
  const direction = query.orderDirection === "asc" ? asc : desc
  // La contrainte générique voit `orderBy` comme `string` ; la config est, elle, indexée par les
  // colonnes que le schéma accepte (`z.enum`), donc la clé existe.
  const columns = [config.sortable[query.orderBy as TQuery["orderBy"]]].flat()
  return [...columns.map((column) => direction(column)), asc(config.tieBreaker)]
}

export const PaginationsServicesImpl: PaginationsServices = {
  toClauses(query, config) {
    return {
      where: and(
        searchFactory(query.search, config.searchable),
        ...filtersFactory(query, config.filters)
      ),
      orderBy: orderByFactory(query, config),
      limit: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
    }
  },
}
