"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchPropertyOptionsApi } from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"

// La liste de choix des biens en ligne, groupés par catégorie (`GET /api/v1/property-options`) : sans
// paramètre, donc sans recherche côté serveur — le champ qui l'affiche filtre la liste chargée. Ne connaît ni
// l'URL ni un tableau : réutilisable ailleurs (un autre formulaire qui choisit un bien).
export function useFetchPropertyOptions() {
  return useQuery({
    queryKey: PROPERTIES.options,
    queryFn: ({ signal }) => fetchPropertyOptionsApi(signal),
  })
}
