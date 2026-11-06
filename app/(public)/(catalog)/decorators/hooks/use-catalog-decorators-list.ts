"use client"

import { useQueryStates } from "nuqs"

import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

import {
  CATALOG_DECORATOR_SORTS,
  CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS,
  CATALOG_DECORATORS_SEARCH_PARAMS,
  toCatalogDecoratorSort,
  toCatalogDecorators,
  toCatalogDecoratorsQuery,
  type CatalogDecoratorSort,
} from "../services/catalog-decorators.utils"
import { useFetchCatalogDecoratorInfiniteCollection } from "./use-fetch-catalog-decorator-infinite-collection"

// Référence stable : un tableau neuf à chaque rendu tant que la requête charge relancerait l'observateur du bas de liste.
const NO_DECORATORS: PublicDecorator[] = []

// Une recherche vidée (à la main, ou « Effacer la recherche ») n'attend pas : la liste entière revient tout de suite.
const isBlank = (search: string) => search.trim() === ""

// La liste de la page publique : l'état d'URL (recherche, tri, sous les noms du DTO) donne la requête, la requête infinie
// donne les décorateurs chargés page après page (cf. `convention-requetes.md` §6).
//
// - **La recherche** : l'URL suit la frappe (en remplaçant l'entrée d'historique), la requête part 500 ms après la dernière
//   touche (`useDebouncedValue`). Le champ affiche l'URL, jamais une valeur en retard.
// - **Le tri** part tout de suite.
// - Changer l'une ou l'autre repart d'une liste neuve (sa propre clé de cache) ; pendant qu'elle charge, les cartes d'avant
//   restent, atténuées (`isRefetching`). `resultsKey` change avec la requête envoyée : la grille remonte avec les nouveaux
//   résultats.
export function useCatalogDecoratorsList() {
  const [params, setParams] = useQueryStates(CATALOG_DECORATORS_SEARCH_PARAMS, {
    history: "replace",
  })
  const search = useDebouncedValue(
    params.search,
    CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS,
    { flushWhen: isBlank }
  )
  const query = toCatalogDecoratorsQuery({ ...params, search })
  const {
    data,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useFetchCatalogDecoratorInfiniteCollection(query)

  return {
    decorators: data ? toCatalogDecorators(data.pages) : NO_DECORATORS,
    // Le total suit la recherche : celui de la première page (les suivantes redisent le même).
    total: data?.pages[0]?.total ?? 0,
    hasData: data !== undefined,
    // Le premier chargement a échoué : rien à montrer.
    isError: isError && !isFetchNextPageError,
    // La page suivante a échoué : les cartes déjà là restent, le pied de liste propose de la redemander.
    isNextPageError: isFetchNextPageError,
    // Une autre recherche ou un autre tri charge : les cartes affichées sont celles d'avant. Une relecture de fond (même
    // requête) ne les atténue pas.
    isRefetching: isPlaceholderData,
    hasNextPage,
    isFetchingNextPage,
    loadMore: () => void fetchNextPage(),
    retry: () => void refetch(),

    search: params.search,
    sort: toCatalogDecoratorSort(params),
    resultsKey: JSON.stringify(query),
    // Une recherche est envoyée : l'état vide propose de l'effacer.
    isSearching: query.search !== undefined,
    setSearch: (value: string) => void setParams({ search: value }),
    setSort: (sort: CatalogDecoratorSort) =>
      void setParams(CATALOG_DECORATOR_SORTS[sort]),
    clearSearch: () => void setParams({ search: null }),
  }
}
