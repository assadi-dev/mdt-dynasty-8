"use client"

import type { PublicDecorator } from "@/features/decorators/dto/schema"

import { toCatalogDecorators } from "../services/catalog-decorators.utils"
import { useFetchCatalogDecoratorInfiniteCollection } from "./use-fetch-catalog-decorator-infinite-collection"

// Référence stable : un tableau neuf à chaque rendu tant que la requête charge relancerait l'observateur du bas de liste.
const NO_DECORATORS: PublicDecorator[] = []

// La liste de la page publique : la requête infinie donne les décorateurs chargés page après page. Pas d'état d'URL : la page
// n'a ni filtre, ni recherche, ni tri.
export function useCatalogDecoratorsList() {
  const {
    data,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useFetchCatalogDecoratorInfiniteCollection()

  return {
    decorators: data ? toCatalogDecorators(data.pages) : NO_DECORATORS,
    // Le total de la première page : les suivantes redisent le même.
    total: data?.pages[0]?.total ?? 0,
    hasData: data !== undefined,
    // Le premier chargement a échoué : rien à montrer.
    isError: isError && !isFetchNextPageError,
    // La page suivante a échoué : les cartes déjà là restent, le pied de liste propose de la redemander.
    isNextPageError: isFetchNextPageError,
    hasNextPage,
    isFetchingNextPage,
    loadMore: () => void fetchNextPage(),
    retry: () => void refetch(),
  }
}
