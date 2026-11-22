"use client"

import {
  parseAsArrayOf,
  parseAsBoolean,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs"
import { useState } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  AUDIT_LOG_SORT_FIELDS,
  AuditCategorySchema,
  type AuditLog,
  type ListAuditLogsDto,
} from "@/features/audit/dto/schema"
import {
  ALL_PERIODS_PARAM,
  resolvePeriod,
  toPeriodParams,
  type Period,
} from "@/lib/period"

import type { AuditLogFilterValue } from "../components/table/audit-log-filters"
import { useFetchAuditLogCollection } from "./use-fetch-audit-log-collection"

// Comme les autres tableaux du back-office : 15 par page, puis 30 et 60.
export const AUDIT_LOG_PAGE_SIZES = [15, 30, 60] as const

// Les filtres, au format de l'API : « Auteur » (`?authorIds=a,b`), « Catégorie » (`?categories=sale,rental`), « À restaurer »
// (`?restorable=true`) et la période (`?from=…&to=…`, ou `?period=all` pour « Toute la période »). Sans période dans l'URL, c'est
// la semaine en cours (voir `resolvePeriod`).
const FILTERS = {
  authorIds: parseAsArrayOf(parseAsString, ","),
  categories: parseAsArrayOf(
    parseAsStringLiteral(AuditCategorySchema.options),
    ","
  ),
  restorable: parseAsBoolean,
  from: parseAsString,
  to: parseAsString,
  period: parseAsStringLiteral([ALL_PERIODS_PARAM] as const),
}

// Les plus récentes d'abord, tant que l'utilisateur ne trie pas une autre colonne.
const OPTIONS = {
  sortFields: AUDIT_LOG_SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: AUDIT_LOG_PAGE_SIZES,
  defaultPageSize: 15,
  filters: FILTERS,
} satisfies UseDataTableOptions<
  (typeof AUDIT_LOG_SORT_FIELDS)[number],
  typeof FILTERS
>

// Références stables : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête charge, et TanStack Table
// recalculerait ses lignes.
const NO_LOGS: AuditLog[] = []
const NO_VALUES: never[] = []

// Le tableau du journal : son état d'URL (page, taille, recherche, tri, filtres) donne la requête de la page affichée
// (`convention-requetes.md` §6). Le journal est en lecture seule : pas de sélection, pas de mutation.
export function useAuditLogsTable() {
  const table = useDataTable(OPTIONS)
  // « Aujourd'hui » à l'ouverture de la page : il date la période par défaut. Il n'est pas affiché, donc le rendu serveur et celui
  // du navigateur ne divergent pas.
  const [today] = useState(() => new Date())

  // La période de l'URL devient les jours `from` et `to` de l'API (la semaine en cours quand l'URL n'en dit rien, rien pour
  // « Toute la période »). Les autres filtres partent tels quels.
  const { from, to, period: periodParam, ...rest } = table.query
  const { period, preset } = resolvePeriod(
    { from: from ?? null, to: to ?? null, period: periodParam ?? null },
    today
  )
  const query: ListAuditLogsDto = {
    ...rest,
    ...(period.from && { from: period.from }),
    ...(period.to && { to: period.to }),
  }

  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchAuditLogCollection(query)

  const authorIds = table.filters.authorIds ?? NO_VALUES
  const categories = table.filters.categories ?? NO_VALUES
  const restorable = table.filters.restorable === true

  return {
    logs: data?.items ?? NO_LOGS,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri, une autre recherche ou un autre filtre charge : les lignes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,

    // La période : une plage de jours. `preset` nomme la période par défaut dès le rendu serveur.
    period,
    preset,
    setPeriod: (next: Period) => table.setFilters(toPeriodParams(next, today)),

    // Les auteurs et les catégories cochés (le panneau « Filtres ») ; aucun : tous. Un seul appel pour les deux : retour en page 1 une fois.
    authorIds,
    categories,
    applyFilters: (next: AuditLogFilterValue) =>
      table.setFilters({
        authorIds: next.authorIds.length > 0 ? next.authorIds : null,
        // Dans l'ordre du catalogue : l'URL reste la même quel que soit l'ordre des coches.
        categories:
          next.categories.length > 0
            ? AuditCategorySchema.options.filter((category) =>
                next.categories.includes(category)
              )
            : null,
      }),

    // « À restaurer » : les suppressions que rien n'a restaurées depuis.
    restorable,
    setRestorable: (next: boolean) =>
      table.setFilters({ restorable: next ? true : null }),

    // La recherche ou un filtre de la barre est actif (la période, elle, a toujours une valeur : la semaine en cours). Une liste
    // vide veut alors dire « aucun résultat », pas « aucune action sur la période ».
    isFiltered:
      table.isSearching ||
      authorIds.length > 0 ||
      categories.length > 0 ||
      restorable,
    // Efface la recherche et les filtres, la période comprise (elle revient à la semaine en cours).
    resetFilters: table.resetFilters,
  }
}
