"use client"

import { useQuery } from "@tanstack/react-query"

import { NotFound } from "@/core/http/http-errors"

import { fetchSimilarPropertiesApi } from "../services/similar-properties.api"
import { SIMILAR_PROPERTIES } from "../services/similar-properties.queries"

// Au plus trois essais pour une panne, aucun pour un bien introuvable : la réponse ne changera pas en réessayant.
const MAX_RETRIES = 3

// Les biens similaires d'un bien (5 au plus : la section en montre 4). `page.tsx` les a préchargés : la section est déjà
// décidée au premier rendu (présente s'il y en a au moins un, masquée sinon), sans requête.
export function useFetchSimilarProperties(id: string) {
  return useQuery({
    queryKey: SIMILAR_PROPERTIES.collection(id),
    queryFn: ({ signal }) => fetchSimilarPropertiesApi(id, signal),
    retry: (failureCount, error) =>
      !(error instanceof NotFound) && failureCount < MAX_RETRIES,
  })
}
