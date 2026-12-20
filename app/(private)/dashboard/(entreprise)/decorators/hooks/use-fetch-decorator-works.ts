"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchDecoratorWorksApi } from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// Les réalisations d'un décorateur, dans l'ordre : lues à l'ouverture de sa fiche. `fresh` relit toujours à
// l'arrivée : « Gérer les images » remplace la liste entière, et une liste en cache effacerait les images ajoutées
// par quelqu'un d'autre entre-temps.
export function useFetchDecoratorWorks(
  id: string,
  { fresh = false, enabled = true }: { fresh?: boolean; enabled?: boolean } = {}
) {
  return useQuery({
    enabled,
    queryKey: DECORATORS.works(id),
    queryFn: ({ signal }) => fetchDecoratorWorksApi(id, signal),
    refetchOnMount: fresh ? "always" : true,
  })
}
