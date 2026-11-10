"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { Forbidden } from "@/core/http/http-errors"
import type { ListZonesDto } from "@/features/zones/dto/schema"

import { fetchZoneCollectionApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

// Réessais par défaut de TanStack Query : le dernier échec est rendu après trois nouvelles tentatives.
const MAX_RETRIES = 3

// `query` : une page, un tri et une recherche. Sans `query`, les valeurs par défaut de l'API. Ne connaît
// pas l'URL : réutilisable ailleurs (liste déroulante, filtre).
export function useFetchZoneCollection(query: ListZonesDto = {}) {
  return useQuery({
    queryKey: ZONES.collectionPage(query),
    queryFn: ({ signal }) => fetchZoneCollectionApi(query, signal),
    placeholderData: keepPreviousData,
    // Un refus (pas de `zone:read`) ne change pas en réessayant : il se rend tout de suite, au lieu de laisser
    // le champ en chargement le temps des nouvelles tentatives.
    retry: (failureCount, error) =>
      !(error instanceof Forbidden) && failureCount < MAX_RETRIES,
  })
}
