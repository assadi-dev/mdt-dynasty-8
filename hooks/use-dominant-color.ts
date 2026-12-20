"use client"

import { FastAverageColor } from "fast-average-color"
import { useEffect, useState } from "react"

// Les presque blancs et les presque noirs (ciel, ombres) dominent souvent une photo sans rien teinter : on les écarte.
// Chaque entrée : rouge, vert, bleu, opacité, écart toléré.
const IGNORED_COLORS: [number, number, number, number, number][] = [
  [255, 255, 255, 255, 50],
  [0, 0, 0, 255, 40],
]

// La couleur qui domine une image (`#rrggbb`) ; `null` sans image, tant qu'elle n'est pas lue ou si la lecture
// échoue. L'image doit venir de la même origine (`/api/v1/media`) : sinon le navigateur interdit d'en lire les pixels.
export function useDominantColor(src: string | null): string | null {
  const [result, setResult] = useState<{ src: string; color: string } | null>(
    null
  )

  useEffect(() => {
    if (!src) return
    let isCurrent = true
    const reader = new FastAverageColor()
    reader
      .getColorAsync(src, {
        algorithm: "dominant",
        ignoredColor: IGNORED_COLORS,
        silent: true,
      })
      .then(({ hex }) => {
        if (isCurrent) setResult({ src, color: hex })
      })
      // Image illisible : la fiche garde son fond de carte.
      .catch(() => {})
    return () => {
      isCurrent = false
      reader.destroy()
    }
  }, [src])

  return result !== null && result.src === src ? result.color : null
}
