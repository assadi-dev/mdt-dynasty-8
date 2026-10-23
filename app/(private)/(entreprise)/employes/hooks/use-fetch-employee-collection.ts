"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListEmployeesDto } from "@/features/employees/dto/schema"

import { fetchEmployeeCollectionApi } from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut
// de l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchEmployeeCollection(query: ListEmployeesDto = {}) {
  return useQuery({
    queryKey: EMPLOYEES.collectionPage(query),
    queryFn: ({ signal }) => fetchEmployeeCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
