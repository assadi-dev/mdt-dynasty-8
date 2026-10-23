"use client"

import { useEffect, useRef, useState } from "react"

// Le défilement infini : un repère à poser sous la liste (`ref` d'un élément), qui appelle `onReach` quand il
// arrive à `margin` de l'écran (400 px par défaut : la page suivante part avant d'être vue). `enabled` : faux
// quand il n'y a rien à charger (plus de page, requête en cours) ; l'observateur est alors coupé. `watch` : un
// nombre qui change à chaque page reçue (le nombre d'éléments) ; l'observateur est alors repris, ce qui
// redéclenche `onReach` si le repère est resté en vue (une page qui ne remplit pas l'écran).
export function useInfiniteSentinel({
  enabled,
  onReach,
  watch,
  margin = 400,
}: {
  enabled: boolean
  onReach: () => void
  watch: number
  margin?: number
}) {
  const [node, setNode] = useState<Element | null>(null)
  // Le dernier `onReach` sans reprendre l'observateur à chaque rendu.
  const reach = useRef(onReach)
  useEffect(() => {
    reach.current = onReach
  })

  useEffect(() => {
    if (!enabled || !node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) reach.current()
      },
      { rootMargin: `${margin}px 0px` }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [enabled, node, watch, margin])

  return setNode
}
