"use client"

import { useCallback, useState } from "react"

// Le nombre de vignettes du rail. Au-delà, la dernière porte « +N » et ouvre la visionneuse.
export const PHOTO_RAIL_SIZE = 5

// Ce que le rail montre pour `total` photos : les `PHOTO_RAIL_SIZE` premières au plus (aucune pour une photo seule : la
// photo principale suffit), et le nombre de photos que la dernière vignette annonce par « +N » (N = total − 4 : celles
// qui restent au-delà des quatre vignettes pleines), 0 quand tout tient dans le rail.
export function toPhotoRail(total: number) {
  if (total <= 1) return { shown: 0, hidden: 0 }
  const shown = Math.min(total, PHOTO_RAIL_SIZE)
  const hidden = total > PHOTO_RAIL_SIZE ? total - (PHOTO_RAIL_SIZE - 1) : 0
  return { shown, hidden }
}

// L'état de la galerie de la fiche : la photo affichée (`index`, partagée par la photo principale, le rail et la
// visionneuse : fermer la visionneuse laisse la photo qu'on y regardait) et l'ouverture de la visionneuse. `hasOpened` :
// la visionneuse a été ouverte au moins une fois — elle n'est chargée qu'à partir de là, puis reste montée (son animation
// de fermeture, puis `afterClose`, ont besoin d'elle).
export function usePhotoViewer() {
  const [index, setIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)

  const openAt = useCallback((position: number) => {
    setIndex(position)
    setIsOpen(true)
    setHasOpened(true)
  }, [])

  return {
    index,
    isOpen,
    hasOpened,
    select: setIndex,
    open: () => {
      setIsOpen(true)
      setHasOpened(true)
    },
    openAt,
    close: () => setIsOpen(false),
  }
}
