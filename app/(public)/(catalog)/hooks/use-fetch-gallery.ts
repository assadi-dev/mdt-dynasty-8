"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { GalleryQueryDto } from "@/features/gallery/dto/schema"

import { fetchGalleryApi } from "../services/gallery.api"
import { GALLERY } from "../services/gallery.queries"

// Les catégories de la galerie et leurs biens, filtrés par `query`. La section a préchargé la lecture sans filtre côté
// serveur (`HydrationBoundary`) : le hook la lit déjà dans le cache, sans squelette ni requête au premier rendu.
// Quand les filtres changent, la liste garde ses cartes (atténuées, `isPlaceholderData`) le temps de la nouvelle
// lecture, plutôt que de repasser par des squelettes.
export function useFetchGallery(query: GalleryQueryDto = {}) {
  return useQuery({
    queryKey: GALLERY.collectionPage(query),
    queryFn: ({ signal }) => fetchGalleryApi(query, signal),
    placeholderData: keepPreviousData,
  })
}
