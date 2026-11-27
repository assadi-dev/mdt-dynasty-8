"use client"

import {
  functionalUpdate,
  type ColumnVisibilityState,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table"
import {
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
  type Nullable,
  type UseQueryStatesKeysMap,
  type Values,
} from "nuqs"
import { useCallback, useMemo, useState } from "react"

import { ORDER_DIRECTIONS } from "@/core/params"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

type OrderDirection = (typeof ORDER_DIRECTIONS)[number]

export type DataTableSort<TSortField extends string> = {
  orderBy: TSortField
  orderDirection: OrderDirection
}

// Les filtres d'une page, tels que l'API les reçoit : un filtre sans valeur (absent, liste vide)
// n'est pas envoyé.
export type DataTableFilterQuery<TFilters extends UseQueryStatesKeysMap> = {
  [K in keyof TFilters]?: NonNullable<Values<TFilters>[K]>
}

// Les paramètres de liste de l'API (`convention-api.md` §5) : ce que le hook de la page passe à
// `useFetch<Ressource>Collection`, tel quel.
export type DataTableQuery<
  TSortField extends string,
  TFilters extends UseQueryStatesKeysMap = NoFilters,
> = {
  page: number
  pageSize: number
  search: string
} & DataTableSort<TSortField> &
  DataTableFilterQuery<TFilters>

// L'état contrôlé d'un `DataTable` et ses actions. Tout part vers l'API : le tableau ne trie, ne
// cherche et ne pagine rien lui-même.
export type DataTableControls = {
  page: number
  pageSize: number
  pageSizeOptions: readonly number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  search: string
  onSearchChange: (search: string) => void
  sorting: SortingState
  onSortingChange: (updater: Updater<SortingState>) => void
  rowSelection: RowSelectionState
  onRowSelectionChange: (updater: Updater<RowSelectionState>) => void
  columnVisibility: ColumnVisibilityState
  onColumnVisibilityChange: (updater: Updater<ColumnVisibilityState>) => void
  // Revient aux colonnes affichées au premier affichage (`initialColumnVisibility`) : « Réinitialiser » du
  // menu « Colonnes ».
  onColumnVisibilityReset: () => void
}

type NoFilters = Record<never, never>

export type UseDataTableOptions<
  TSortField extends string,
  TFilters extends UseQueryStatesKeysMap = NoFilters,
> = {
  // Les colonnes que l'API sait trier (`EMPLOYEE_SORT_FIELDS`) : un id de colonne hors de cette
  // liste n'est jamais envoyé.
  sortFields: readonly TSortField[]
  defaultSort: DataTableSort<TSortField>
  pageSizes: readonly number[]
  defaultPageSize: number
  // Colonnes masquées au premier affichage (`{ createdAt: false }`).
  initialColumnVisibility?: ColumnVisibilityState
  // Les filtres de la page, en parsers nuqs nommés comme le champ du DTO de liste
  // (`{ roleIds: parseAsArrayOf(parseAsString, ",") }` → `?roleIds=a,b`).
  filters?: TFilters
}

const FIRST_PAGE = 1
const SEARCH_DEBOUNCE_MS = 300
const NO_SELECTION: RowSelectionState = {}
const ALL_VISIBLE: ColumnVisibilityState = {}
const NO_FILTERS: NoFilters = {}

// Un filtre a une valeur : ni absent, ni liste vide.
const hasValue = (value: unknown) =>
  value !== null &&
  value !== undefined &&
  !(Array.isArray(value) && value.length === 0)

// L'état d'un tableau paginé côté serveur. La page, sa taille, la recherche, le tri et les filtres
// vivent dans l'URL, sous les noms du DTO de liste (`page`, `pageSize`, `search`, `orderBy`,
// `orderDirection`, `roleIds`…) : un lien partagé ou le bouton retour rouvrent le tableau tel quel.
// Les valeurs par défaut n'y sont pas écrites.
//
// Le hook rend `query` (les paramètres de l'API, recherche temporisée) et `controls` (à donner à
// `DataTable`). Changer la recherche, un filtre, le tri ou la taille de page ramène en page 1.
//
// La sélection couvre toutes les pages : changer de page, de taille de page ou de tri la garde ; une autre
// recherche ou un autre filtre la vide, la liste n'étant plus la même. Elle vit dans l'état du tableau
// (rien dans l'URL ni dans le navigateur) : quitter l'écran la perd. Les lignes cochées des autres pages se
// retrouvent par `useSelectedRows`. Les options sont des constantes de module de la page.
export function useDataTable<
  const TSortField extends string,
  TFilters extends UseQueryStatesKeysMap = NoFilters,
>({
  sortFields,
  defaultSort,
  pageSizes,
  defaultPageSize,
  initialColumnVisibility = ALL_VISIBLE,
  filters = NO_FILTERS as TFilters,
}: UseDataTableOptions<TSortField, TFilters>) {
  const parsers = useMemo(
    () => ({
      page: parseAsInteger.withDefault(FIRST_PAGE),
      pageSize: parseAsNumberLiteral(pageSizes).withDefault(defaultPageSize),
      search: parseAsString.withDefault(""),
      orderBy: parseAsStringLiteral(sortFields).withDefault(
        defaultSort.orderBy
      ),
      orderDirection: parseAsStringLiteral(ORDER_DIRECTIONS).withDefault(
        defaultSort.orderDirection
      ),
    }),
    [sortFields, defaultSort, pageSizes, defaultPageSize]
  )
  const [params, setParams] = useQueryStates(parsers)
  const [filterValues, setFilterValues] = useQueryStates(filters)
  const { page, pageSize, search, orderDirection } = params
  // Le défaut est déjà appliqué par le parser ; le type générique de nuqs l'ignore.
  const orderBy: TSortField = params.orderBy ?? defaultSort.orderBy

  // La saisie met l'URL à jour tout de suite ; la requête attend une pause de frappe.
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS)

  // Le tri affiché est celui que l'API applique, défaut compris : l'en-tête de la colonne triée
  // par défaut porte sa flèche.
  const sorting = useMemo<SortingState>(
    () => [{ id: orderBy, desc: orderDirection === "desc" }],
    [orderBy, orderDirection]
  )

  const filterQuery = Object.fromEntries(
    Object.entries(filterValues).filter(([, value]) => hasValue(value))
  ) as DataTableFilterQuery<TFilters>
  const filterKey = JSON.stringify(filterQuery)

  // La sélection est rattachée à la recherche et aux filtres qui l'ont vue naître. Quand ils changent (même
  // par un lien ou le bouton retour), elle est effacée pendant le rendu, sans effet à synchroniser : seulement
  // masquée, elle reviendrait avec la même recherche.
  const scope = `${search.trim()}|${filterKey}`
  const [selection, setSelection] = useState({ scope, ids: NO_SELECTION })
  if (selection.scope !== scope) setSelection({ scope, ids: NO_SELECTION })
  const rowSelection = selection.scope === scope ? selection.ids : NO_SELECTION
  const selectedIds = useMemo(() => Object.keys(rowSelection), [rowSelection])

  // Références stables : les colonnes d'une page, qui portent ses actions de ligne, en dépendent.
  const clearSelection = useCallback(
    () => setSelection((previous) => ({ ...previous, ids: NO_SELECTION })),
    []
  )
  const deselect = useCallback(
    (id: string) =>
      setSelection((previous) => {
        if (!previous.ids[id]) return previous
        const ids = { ...previous.ids }
        delete ids[id]
        return { ...previous, ids }
      }),
    []
  )

  const [columnVisibility, setColumnVisibility] = useState(
    initialColumnVisibility
  )

  const controls: DataTableControls = {
    page,
    pageSize,
    pageSizeOptions: pageSizes,
    onPageChange: (next) => setParams({ page: next }),
    onPageSizeChange: (next) =>
      setParams({
        pageSize: pageSizes.find((size) => size === next) ?? null,
        page: null,
      }),
    search,
    // La frappe remplace l'entrée d'historique plutôt que d'en empiler une par touche.
    onSearchChange: (next) =>
      setParams({ search: next, page: null }, { history: "replace" }),
    sorting,
    // Un seul tri à la fois. Retirer le tri (troisième clic) revient au tri par défaut.
    onSortingChange: (updater) => {
      const [next] = functionalUpdate(updater, sorting)
      const field = sortFields.find((sortField) => sortField === next?.id)
      setParams(
        field && next
          ? {
              orderBy: field,
              orderDirection: next.desc ? "desc" : "asc",
              page: null,
            }
          : { orderBy: null, orderDirection: null, page: null }
      )
    },
    rowSelection,
    onRowSelectionChange: (updater) =>
      setSelection((previous) => ({
        ...previous,
        ids: functionalUpdate(updater, previous.ids),
      })),
    columnVisibility,
    onColumnVisibilityChange: (updater) =>
      setColumnVisibility((previous) => functionalUpdate(updater, previous)),
    onColumnVisibilityReset: () => setColumnVisibility(initialColumnVisibility),
  }

  const query = {
    ...filterQuery,
    page,
    pageSize,
    search: debouncedSearch,
    orderBy,
    orderDirection,
  } as DataTableQuery<TSortField, TFilters>

  const isSearching = search.trim() !== ""
  const isFiltered = isSearching || Object.keys(filterQuery).length > 0

  return {
    query,
    controls,
    // Les ids cochés, toutes pages confondues, dans l'ordre où ils l'ont été.
    selectedIds,
    clearSelection,
    // Retire une ligne de la sélection (elle vient d'être supprimée).
    deselect,
    // Les valeurs des filtres de la page (null : pas de filtre) ; les changer ramène en page 1.
    filters: filterValues,
    setFilters: (next: Partial<Nullable<Values<TFilters>>>) => {
      void setFilterValues(next)
      void setParams({ page: null })
    },
    // Une recherche ou un filtre est actif : une liste vide veut dire « aucun résultat », pas
    // « aucune donnée ».
    isSearching,
    isFiltered,
    resetSearch: () => setParams({ search: null, page: null }),
    // Efface la recherche et tous les filtres.
    resetFilters: () => {
      void setFilterValues(null)
      void setParams({ search: null, page: null })
    },
  }
}
