"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchCatalogDecoratorApi } from "../services/catalog-decorators.api"
import { CATALOG_DECORATORS } from "../services/catalog-decorators.queries"

// La fiche publique d'un décorateur, lue quand sa fenêtre s'ouvre. Rien n'est préchargé : seuls ceux dont on ouvre la
// carte sont lus, un à la fois.
export function useFetchCatalogDecorator(id: string) {
  return useQuery({
    queryKey: CATALOG_DECORATORS.detail(id),
    queryFn: ({ signal }) => fetchCatalogDecoratorApi(id, signal),
  })
}
