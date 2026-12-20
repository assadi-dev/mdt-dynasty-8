"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchDecoratorWorksApi } from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// Les réalisations d'un décorateur, dans l'ordre : lues à l'ouverture de sa fiche.
export function useFetchDecoratorWorks(id: string) {
  return useQuery({
    queryKey: DECORATORS.works(id),
    queryFn: ({ signal }) => fetchDecoratorWorksApi(id, signal),
  })
}
