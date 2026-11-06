"use client"

import { useEffect, useState } from "react"

// Une carte entre quand son haut passe sous 92 % de la hauteur de l'écran : elle est vraiment là, pas seulement
// effleurée par le bas.
const ROOT_MARGIN = "0px 0px -8% 0px"

// `rank` : la place de l'élément dans le lot qui arrive à l'écran en même temps (0, 1, 2…).
type OnEnter = (rank: number) => void

export type EntranceObserver = {
  // Surveille `node` ; `onEnter` est appelé **une fois**, avec son rang, quand il arrive à l'écran. Rend la fonction
  // qui arrête de le surveiller.
  observe: (node: Element, onEnter: OnEnter) => () => void
}

// **Un seul `IntersectionObserver` pour toute la grille**, pas un par carte : chaque carte s'y inscrit et s'en retire
// dès son entrée. Les cartes qui arrivent à l'écran dans le même rappel (une rangée, ou deux après un changement de
// filtres) forment un lot : chacune reçoit son rang dans ce lot, dans l'ordre du document (celui des inscriptions), d'où
// la carte tire son délai. Aucune lecture de mise en page : l'observateur fait le calcul hors du fil
// principal.
//
// Créé paresseusement à la première inscription (un effet, donc jamais côté serveur) et coupé au démontage de la
// grille. Sans `IntersectionObserver`, la carte entre tout de suite.
function createEntranceObserver() {
  const callbacks = new Map<Element, OnEnter>()
  let observer: IntersectionObserver | null = null

  const handle: IntersectionObserverCallback = (entries) => {
    let rank = 0
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.target) continue
      const onEnter = callbacks.get(entry.target)
      if (!onEnter) continue
      callbacks.delete(entry.target)
      observer?.unobserve(entry.target)
      onEnter(rank)
      rank += 1
    }
  }

  return {
    observe(node: Element, onEnter: OnEnter) {
      if (typeof IntersectionObserver === "undefined") {
        onEnter(0)
        return () => {}
      }
      observer ??= new IntersectionObserver(handle, { rootMargin: ROOT_MARGIN })
      callbacks.set(node, onEnter)
      observer.observe(node)
      return () => {
        callbacks.delete(node)
        observer?.unobserve(node)
      }
    },
    disconnect() {
      observer?.disconnect()
      observer = null
      callbacks.clear()
    },
  }
}

export function useEntranceObserver(): EntranceObserver {
  const [entrance] = useState(createEntranceObserver)
  useEffect(() => () => entrance.disconnect(), [entrance])
  return entrance
}
