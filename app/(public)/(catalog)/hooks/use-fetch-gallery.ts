"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchGalleryApi } from "../services/gallery.api"
import { GALLERY } from "../services/gallery.queries"

// Les catégories de la galerie et leurs biens, dans l'ordre d'affichage. La section les a préchargées côté serveur
// (`HydrationBoundary`) : le hook les lit déjà dans le cache, sans squelette ni requête au premier rendu, et ne les
// relit qu'une fois `staleTime` écoulé.
export function useFetchGallery() {
  return useQuery({
    queryKey: GALLERY.collection,
    queryFn: ({ signal }) => fetchGalleryApi(signal),
  })
}
