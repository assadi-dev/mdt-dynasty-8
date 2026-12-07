// `nuqs/server` et non `nuqs` : ce fichier est lu par la page (Server Component, `createLoader`) **et** par le hook de la
// liste (`useQueryStates`). L'entrée `nuqs` porte `"use client"` ; celle-ci, les mêmes parseurs sans cette directive.
import {
  createLoader,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server"

import {
  EMPTY_PROPERTY_FILTERS,
  type PropertyFiltersDraft,
} from "@/app/(public)/catalog/lib/property-filters"
import { ORDER_DIRECTIONS } from "@/core/params"
import {
  CATALOG_PROPERTY_SORT_FIELDS,
  PROPERTY_SEARCH_MAX_LENGTH,
  type ListCatalogPropertiesDto,
} from "@/features/properties/dto/schema"

const AVAILABILITY_PARAMS = ["true", "false"] as const

// Taille de chaque page du défilement infini : 12 se divise par 1, 2, 3 et 4, les colonnes de la grille selon la
// largeur. Chaque page remplit donc des rangées entières ; seule la dernière peut rester incomplète (cases vides).
export const CATALOG_PAGE_SIZE = 12

// L'état d'URL du catalogue, **sous les noms du DTO de liste** (`listCatalogPropertiesSchema`) : ceux que la Galerie de
// l'accueil y pose déjà (`toPropertiesUrl` : `search`, `typeId`, `categoryId`, `isAvailable`), plus le tri. Mêmes
// parseurs côté serveur (`loadCatalogSearchParams`, le préchargement de `page.tsx`) et côté navigateur
// (`useCatalogPropertiesList`) : les deux calculent la même requête, donc la même clé de cache. Les valeurs par défaut
// ne s'écrivent pas dans l'URL ; une valeur illisible (`orderBy=salePrice`, `isAvailable=peut-etre`) est ignorée.
// `isAvailable` reste le texte de l'URL (`"true"` / `"false"`, ce qu'écrit la Galerie) : `parseAsBoolean` lirait toute
// autre valeur comme `false`.
export const CATALOG_SEARCH_PARAMS = {
  search: parseAsString.withDefault(""),
  typeId: parseAsString,
  categoryId: parseAsString,
  isAvailable: parseAsStringLiteral(AVAILABILITY_PARAMS),
  orderBy: parseAsStringLiteral(CATALOG_PROPERTY_SORT_FIELDS),
  orderDirection: parseAsStringLiteral(ORDER_DIRECTIONS),
}

export type CatalogSearchParams = inferParserType<typeof CATALOG_SEARCH_PARAMS>

export const loadCatalogSearchParams = createLoader(CATALOG_SEARCH_PARAMS)

// La requête du catalogue (sans `page` : c'est le paramètre de page de la requête infinie) tirée de l'état d'URL. Un
// filtre vide est omis : l'API applique son défaut. La recherche est coupée à sa longueur maximale plutôt que refusée :
// un lien trop long ouvre quand même le catalogue.
export function toCatalogQuery(
  params: CatalogSearchParams
): Omit<ListCatalogPropertiesDto, "page"> {
  const search = params.search.trim().slice(0, PROPERTY_SEARCH_MAX_LENGTH)
  return {
    pageSize: CATALOG_PAGE_SIZE,
    ...(search && { search }),
    ...(params.typeId && { typeId: params.typeId }),
    ...(params.categoryId && { categoryId: params.categoryId }),
    ...(params.isAvailable && { isAvailable: params.isAvailable === "true" }),
    ...(params.orderBy && { orderBy: params.orderBy }),
    ...(params.orderDirection && { orderDirection: params.orderDirection }),
  }
}

// --- Le tri : une liste fermée de choix (Strategy), chacun un couple `orderBy` / `orderDirection` ---

export const CATALOG_SORTS = {
  recent: { orderBy: "createdAt", orderDirection: "desc" },
  oldest: { orderBy: "createdAt", orderDirection: "asc" },
  nameAsc: { orderBy: "name", orderDirection: "asc" },
  nameDesc: { orderBy: "name", orderDirection: "desc" },
} as const satisfies Record<
  string,
  {
    orderBy: (typeof CATALOG_PROPERTY_SORT_FIELDS)[number]
    orderDirection: (typeof ORDER_DIRECTIONS)[number]
  }
>

export type CatalogSort = keyof typeof CATALOG_SORTS

// Le tri par défaut, celui de l'API (`createdAt`, `desc`) : il ne s'écrit pas dans l'URL.
export const DEFAULT_CATALOG_SORT: CatalogSort = "recent"

const SORT_KEYS = Object.keys(CATALOG_SORTS) as CatalogSort[]

// Le choix de tri que l'URL désigne. Un sens absent est celui de l'API (`desc`) ; un couple qu'aucun choix ne porte
// revient au défaut.
export function toCatalogSort({
  orderBy,
  orderDirection,
}: Pick<CatalogSearchParams, "orderBy" | "orderDirection">): CatalogSort {
  const by = orderBy ?? CATALOG_SORTS[DEFAULT_CATALOG_SORT].orderBy
  const direction = orderDirection ?? "desc"
  return (
    SORT_KEYS.find(
      (key) =>
        CATALOG_SORTS[key].orderBy === by &&
        CATALOG_SORTS[key].orderDirection === direction
    ) ?? DEFAULT_CATALOG_SORT
  )
}

export const isCatalogSort = (value: string): value is CatalogSort =>
  SORT_KEYS.some((key) => key === value)

// --- Le brouillon du panneau : ce que les champs éditent avant « Valider » ---

export type CatalogFiltersDraft = PropertyFiltersDraft & { sort: CatalogSort }

export const EMPTY_CATALOG_FILTERS: CatalogFiltersDraft = {
  ...EMPTY_PROPERTY_FILTERS,
  sort: DEFAULT_CATALOG_SORT,
}

// L'état d'URL relu en brouillon : ce que le panneau affiche à l'ouverture de la page (les filtres posés par la Galerie
// de l'accueil, un lien partagé).
export function toCatalogDraft(
  params: CatalogSearchParams
): CatalogFiltersDraft {
  return {
    search: params.search,
    typeId: params.typeId ?? "",
    categoryId: params.categoryId ?? "",
    isAvailable: params.isAvailable ?? "",
    sort: toCatalogSort(params),
  }
}

// Le brouillon validé, en valeurs d'URL : `null` retire le paramètre (un filtre vide, le tri par défaut).
export function toCatalogSearchParams(
  draft: CatalogFiltersDraft
): CatalogSearchParams {
  const sort = CATALOG_SORTS[draft.sort]
  const isDefaultSort = draft.sort === DEFAULT_CATALOG_SORT
  return {
    search: draft.search.trim(),
    typeId: draft.typeId || null,
    categoryId: draft.categoryId || null,
    isAvailable: draft.isAvailable || null,
    orderBy: isDefaultSort ? null : sort.orderBy,
    orderDirection: isDefaultSort ? null : sort.orderDirection,
  }
}

// Combien des listes du popover (type, catégorie, disponibilité, tri) s'écartent de leur défaut : le nombre du bouton
// « Filtres » et ce qui allume « Réinitialiser ». La recherche reste dans la barre, elle ne compte pas ici.
export const countCatalogSelectorFilters = (draft: CatalogFiltersDraft) =>
  [draft.typeId, draft.categoryId, draft.isAvailable].filter(Boolean).length +
  (draft.sort === DEFAULT_CATALOG_SORT ? 0 : 1)

// Des filtres sont-ils posés (hors tri) ? L'état vide propose alors de les effacer.
export const hasCatalogFilters = (params: CatalogSearchParams) =>
  params.search.trim() !== "" ||
  Boolean(params.typeId) ||
  Boolean(params.categoryId) ||
  params.isAvailable !== null
