"use client"

import { useMediaQuery } from "@/hooks/use-media-query"

import type { PhotoPageSize } from "../types"

// Le seuil `sm` de Tailwind (40rem) : le même que `sm:grid-cols-3` de la galerie, pour que le nombre de
// photos par page et le nombre de colonnes changent au même pixel.
const SM_QUERY = "(min-width: 40rem)"

// Deux colonnes de deux rangées sous `sm`, trois colonnes de deux rangées au-delà : toujours deux
// rangées pleines (la maquette en montre deux). Une valeur qui n'est pas un multiple des colonnes
// laisserait une rangée à moitié vide.
export const PHOTOS_PER_PAGE = { base: 4, sm: 6 } as const

// Le nombre de photos d'une page de la galerie, selon la taille de l'écran : `base` sous `sm`, `sm` à
// partir de `sm`. Un nombre seul est une taille fixe. La valeur suit le redimensionnement de la fenêtre,
// et `usePhotoPages` garde alors visible la photo qu'on regardait.
export function usePhotoPageSize(pageSize: PhotoPageSize = PHOTOS_PER_PAGE) {
  const isSm = useMediaQuery(SM_QUERY)
  if (typeof pageSize === "number") return pageSize
  return isSm ? pageSize.sm : pageSize.base
}
