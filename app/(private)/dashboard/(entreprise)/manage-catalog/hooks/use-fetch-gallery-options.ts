"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchGalleryOptionsApi } from "../services/gallery.api"
import { MANAGED_GALLERY } from "../services/gallery.queries"

// Les choix de la page : catégories de biens et biens en ligne (`manage-catalog:read`). Servent aux deux fenêtres
// « Ajouter une catégorie » et « Ajouter des biens » ; `enabled` les laisse à quelqu'un qui ne peut pas modifier.
export function useFetchGalleryOptions({ enabled = true } = {}) {
  return useQuery({
    queryKey: MANAGED_GALLERY.options,
    queryFn: ({ signal }) => fetchGalleryOptionsApi(signal),
    enabled,
  })
}
