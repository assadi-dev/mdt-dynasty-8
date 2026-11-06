"use client"

import { useQuery } from "@tanstack/react-query"

import { NotFound } from "@/core/http/http-errors"

import { fetchCatalogPropertyApi } from "../services/catalog-property.api"
import { CATALOG_PROPERTY } from "../services/catalog-property.queries"

// Au plus trois essais pour une panne, aucun pour un bien introuvable : la réponse ne changera pas en réessayant.
const MAX_RETRIES = 3

// La fiche publique d'un bien. `page.tsx` l'a préchargée côté serveur (`HydrationBoundary`) : elle est déjà dans le cache
// au premier rendu, sans squelette ni requête, et n'est relue qu'une fois `staleTime` écoulé. Si le bien est retiré du
// catalogue entre-temps (supprimé, hors ligne), la relecture lève `NotFound` : la page affiche alors « introuvable ».
export function useFetchCatalogProperty(id: string) {
  return useQuery({
    queryKey: CATALOG_PROPERTY.detail(id),
    queryFn: ({ signal }) => fetchCatalogPropertyApi(id, signal),
    retry: (failureCount, error) =>
      !(error instanceof NotFound) && failureCount < MAX_RETRIES,
  })
}
