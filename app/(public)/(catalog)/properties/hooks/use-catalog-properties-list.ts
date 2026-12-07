"use client"

import { useQueryStates } from "nuqs"

import type { CatalogProperty } from "@/features/properties/dto/schema"

import {
  CATALOG_SEARCH_PARAMS,
  EMPTY_CATALOG_FILTERS,
  hasCatalogFilters,
  isDefaultCatalogView,
  toCatalogDraft,
  toCatalogQuery,
  toCatalogSearchParams,
  toCatalogStartPage,
  type CatalogFiltersDraft,
} from "../services/catalog-properties.utils"
import { useFetchCatalogPropertyInfiniteCollection } from "./use-fetch-catalog-property-infinite-collection"

// Référence stable : un tableau neuf à chaque rendu tant que la requête charge relancerait l'observateur du bas de liste.
const NO_PROPERTIES: CatalogProperty[] = []

// La liste du catalogue public : l'état d'URL (recherche, filtres, tri, sous les noms du DTO) donne la requête, la
// requête infinie donne les biens chargés page après page (cf. `convention-requetes.md` §6).
//
// **Les filtres s'appliquent à « Valider »**, pas à la frappe : l'URL ne change qu'à `apply`, d'un coup (une seule
// requête), en remplaçant l'entrée d'historique. Changer de filtres repart d'une liste neuve (sa propre clé de cache).
// `filtersKey` change avec l'état appliqué : le panneau y remet son brouillon (le bouton retour, « Effacer les
// filtres », un lien de la Galerie suivi depuis cette page).
export function useCatalogPropertiesList() {
  const [params, setParams] = useQueryStates(CATALOG_SEARCH_PARAMS, {
    history: "replace",
  })
  const query = toCatalogQuery(params)
  const startPage = toCatalogStartPage(params)
  const {
    data,
    isPending,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useFetchCatalogPropertyInfiniteCollection(query, startPage)

  const firstPage = data?.pages[0]
  const properties = data
    ? data.pages.flatMap((page) => page.items)
    : NO_PROPERTIES

  return {
    properties,
    // Les totaux suivent les filtres : ceux de la première page (les suivantes redisent les mêmes).
    total: firstPage?.total ?? 0,
    availableTotal: firstPage?.availableTotal ?? 0,
    hasData: data !== undefined,
    isPending,
    // Le premier chargement a échoué : rien à montrer.
    isError: isError && !isFetchNextPageError,
    // La page suivante a échoué : les cartes déjà là restent, le pied de liste propose de la redemander.
    isNextPageError: isFetchNextPageError,
    // D'autres filtres chargent : les cartes affichées sont celles d'avant. Une relecture de fond (même filtres) ne
    // les atténue pas.
    isRefetching: isPlaceholderData,
    hasNextPage,
    isFetchingNextPage,
    loadMore: () => void fetchNextPage(),
    retry: () => void refetch(),

    startPage,
    // Le nombre de pages à lier sous la liste : celles du catalogue entier seulement (0 : aucun lien).
    linkedPages: isDefaultCatalogView(params) ? (firstPage?.pageCount ?? 0) : 0,

    draft: toCatalogDraft(params),
    filtersKey: JSON.stringify(query),
    isFiltered: hasCatalogFilters(params),
    apply: (draft: CatalogFiltersDraft) =>
      void setParams(toCatalogSearchParams(draft)),
    reset: () => void setParams(toCatalogSearchParams(EMPTY_CATALOG_FILTERS)),
  }
}
