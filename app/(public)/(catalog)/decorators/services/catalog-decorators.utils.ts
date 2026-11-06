// `nuqs/server` et non `nuqs` : ce fichier est lu par la page (Server Component, `createLoader`) **et** par le hook de la
// liste (`useQueryStates`). L'entrée `nuqs` porte `"use client"` ; celle-ci, les mêmes parseurs sans cette directive.
import {
  createLoader,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server"

import { ORDER_DIRECTIONS } from "@/core/params"
import {
  CATALOG_DECORATOR_SORT_FIELDS,
  DECORATOR_SEARCH_MAX_LENGTH,
  DEFAULT_CATALOG_DECORATOR_ORDER_BY,
  DEFAULT_CATALOG_DECORATOR_ORDER_DIRECTION,
  type ListCatalogDecoratorsDto,
  type PublicDecorator,
} from "@/features/decorators/dto/schema"

// Taille de chaque page du défilement infini : 12 se divise par 2, 3 et 4, les colonnes de la grille selon la largeur.
// Chaque page remplit donc des rangées entières ; seule la dernière peut rester incomplète (cases vides).
export const CATALOG_DECORATORS_PAGE_SIZE = 12

// La recherche part vers l'API 500 ms après la dernière frappe (décision de l'utilisateur, cf. decisions/decorateurs.md) ;
// l'URL, elle, suit la frappe. Le tri part tout de suite.
export const CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS = 500

// L'état d'URL de la page, **sous les noms du DTO de liste** (`listCatalogDecoratorsSchema`) : `search`, `orderBy`,
// `orderDirection`. Mêmes parseurs côté serveur (`loadCatalogDecoratorsSearchParams`, le préchargement de `page.tsx`) et
// côté navigateur (`useCatalogDecoratorsList`) : les deux calculent la même requête, donc la même clé de cache. Les valeurs
// par défaut (recherche vide, nom de A à Z) ne s'écrivent pas dans l'URL (`clearOnDefault`, le comportement de nuqs 2) ;
// une valeur illisible (`orderBy=phone`, `orderDirection=haut`) est ignorée : la page s'ouvre sur le défaut.
export const CATALOG_DECORATORS_SEARCH_PARAMS = {
  search: parseAsString.withDefault(""),
  orderBy: parseAsStringLiteral(CATALOG_DECORATOR_SORT_FIELDS).withDefault(
    DEFAULT_CATALOG_DECORATOR_ORDER_BY
  ),
  orderDirection: parseAsStringLiteral(ORDER_DIRECTIONS).withDefault(
    DEFAULT_CATALOG_DECORATOR_ORDER_DIRECTION
  ),
}

export type CatalogDecoratorsSearchParams = inferParserType<
  typeof CATALOG_DECORATORS_SEARCH_PARAMS
>

export const loadCatalogDecoratorsSearchParams = createLoader(
  CATALOG_DECORATORS_SEARCH_PARAMS
)

// La requête de la page (sans `page` : c'est le paramètre de page de la requête infinie), tirée de l'état d'URL, la même
// côté serveur et navigateur. Une recherche vide est omise. Elle est coupée à sa longueur maximale plutôt que refusée :
// un lien trop long ouvre quand même la page.
export function toCatalogDecoratorsQuery({
  search,
  orderBy,
  orderDirection,
}: CatalogDecoratorsSearchParams): Omit<ListCatalogDecoratorsDto, "page"> {
  const term = search.trim().slice(0, DECORATOR_SEARCH_MAX_LENGTH)
  return {
    pageSize: CATALOG_DECORATORS_PAGE_SIZE,
    ...(term && { search: term }),
    orderBy,
    orderDirection,
  }
}

// --- Le tri : une liste fermée de choix (Strategy), chacun un couple `orderBy` / `orderDirection` ---

// Dans l'ordre du menu. Les quatre couples possibles ont chacun leur choix : toute URL lisible en désigne un. Ajouter un
// tri, c'est une entrée ici et son libellé dans `CATALOG.decoratorsPage.panel.sorts`.
export const CATALOG_DECORATOR_SORTS = {
  alphabetical: { orderBy: "lastName", orderDirection: "asc" },
  alphabeticalReverse: { orderBy: "lastName", orderDirection: "desc" },
  recent: { orderBy: "createdAt", orderDirection: "desc" },
  oldest: { orderBy: "createdAt", orderDirection: "asc" },
} as const satisfies Record<
  string,
  Pick<CatalogDecoratorsSearchParams, "orderBy" | "orderDirection">
>

export type CatalogDecoratorSort = keyof typeof CATALOG_DECORATOR_SORTS

export const CATALOG_DECORATOR_SORT_KEYS = Object.keys(
  CATALOG_DECORATOR_SORTS
) as CatalogDecoratorSort[]

// Le choix par défaut, celui de l'API : par nom, de A à Z.
export const DEFAULT_CATALOG_DECORATOR_SORT: CatalogDecoratorSort =
  "alphabetical"

// Le choix de tri que l'URL désigne.
export function toCatalogDecoratorSort({
  orderBy,
  orderDirection,
}: Pick<
  CatalogDecoratorsSearchParams,
  "orderBy" | "orderDirection"
>): CatalogDecoratorSort {
  return (
    CATALOG_DECORATOR_SORT_KEYS.find(
      (key) =>
        CATALOG_DECORATOR_SORTS[key].orderBy === orderBy &&
        CATALOG_DECORATOR_SORTS[key].orderDirection === orderDirection
    ) ?? DEFAULT_CATALOG_DECORATOR_SORT
  )
}

export const isCatalogDecoratorSort = (
  value: string
): value is CatalogDecoratorSort =>
  CATALOG_DECORATOR_SORT_KEYS.some((key) => key === value)

// Les décorateurs chargés, page après page, chacun une seule fois. La pagination se fait par décalage : un décorateur inscrit
// entre deux pages décale la liste d'un cran, et le dernier de la page d'avant revient en tête de la suivante. Sans ce tri,
// deux cartes auraient la même clé.
export function toCatalogDecorators(pages: { items: PublicDecorator[] }[]) {
  const decorators = new Map<string, PublicDecorator>()
  for (const page of pages) {
    for (const decorator of page.items) {
      if (!decorators.has(decorator.id)) decorators.set(decorator.id, decorator)
    }
  }
  return [...decorators.values()]
}
