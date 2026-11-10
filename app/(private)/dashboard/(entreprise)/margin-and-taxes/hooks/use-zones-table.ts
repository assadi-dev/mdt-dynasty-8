"use client"

import { useMemo } from "react"

import {
  useDataTable,
  type UseDataTableOptions,
} from "@/components/shared/DataTable/hooks/use-data-table"
import {
  ZONE_SORT_FIELDS,
  type ZoneWithUsage,
} from "@/features/zones/dto/schema"

import { useFetchZoneCollection } from "./use-fetch-zone-collection"

// « 15 par page » comme les autres tableaux, puis 30 et 60.
export const ZONE_PAGE_SIZES = [15, 30, 60] as const

// Les deux colonnes triables du tableau : le nom et la date d'ajout. L'API sait aussi trier par date de
// modification, mais aucune colonne ne la montre.
const SORT_FIELDS = [
  "name",
  "createdAt",
] as const satisfies readonly (typeof ZONE_SORT_FIELDS)[number][]

// Les derniers ajoutés d'abord, tant que l'utilisateur ne trie pas autrement (comme les marges et les taxes).
const OPTIONS = {
  sortFields: SORT_FIELDS,
  defaultSort: { orderBy: "createdAt", orderDirection: "desc" },
  pageSizes: ZONE_PAGE_SIZES,
  defaultPageSize: 15,
} satisfies UseDataTableOptions<(typeof SORT_FIELDS)[number]>

// Référence stable : `data?.items ?? []` créerait un tableau neuf à chaque rendu tant que la requête
// charge, et TanStack Table recalculerait ses lignes.
const NO_ZONES: ZoneWithUsage[] = []

// Le tableau des secteurs : son état d'URL (page, taille, recherche, tri) donne la requête de la page
// affichée (cf. `convention-requetes.md` §6).
export function useZonesTable() {
  const table = useDataTable(OPTIONS)
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } =
    useFetchZoneCollection(table.query)
  const zones = data?.items ?? NO_ZONES

  // Les secteurs cochés, parmi les lignes affichées (un id resté d'une ligne disparue est ignoré).
  const { selectedIds } = table
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return zones.filter((zone) => ids.has(zone.id))
  }, [zones, selectedIds])

  return {
    zones,
    total: data?.total ?? 0,
    pageCount: data?.pageCount ?? 0,
    isPending,
    isError,
    // Une autre page, un autre tri ou une autre recherche charge : les lignes affichées sont celles d'avant.
    isRefetching: isPlaceholderData || (isFetching && !isPending),
    refetch,
    controls: table.controls,
    selected,
    clearSelection: table.clearSelection,

    isFiltered: table.isFiltered,
    resetFilters: table.resetFilters,
  }
}
