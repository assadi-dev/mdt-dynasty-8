"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchVisiblePropertyCategoriesApi } from "../services/property-categories.api"
import { VISIBLE_PROPERTY_CATEGORIES } from "../services/property-categories.queries"

// Les catégories de biens visibles, dans l'ordre du nom : les choix de la liste « Catégorie » du catalogue. La
// section les a préchargées côté serveur (`HydrationBoundary`) : le hook les lit déjà dans le cache, sans requête au
// premier rendu.
export function useFetchVisiblePropertyCategories() {
  return useQuery({
    queryKey: VISIBLE_PROPERTY_CATEGORIES.collection,
    queryFn: ({ signal }) => fetchVisiblePropertyCategoriesApi(signal),
  })
}
