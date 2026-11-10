"use client"

import { useEffect, useState } from "react"

// La largeur utile d'un élément (sans sa barre de défilement), tenue à jour quand il change de taille : fenêtre
// redimensionnée, écran qu'on tourne. 0 tant qu'il n'est pas mesuré. `ResizeObserver` annonce la taille dès
// l'observation : pas de mesure initiale à part.
export function useElementWidth(element: HTMLElement | null) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return width
}
