"use client"

import { useReducedMotion } from "motion/react"
import { useCallback, useEffect, useState } from "react"

// La tolérance (en px) des positions de défilement : le navigateur arrondit `scrollLeft`, et l'aimantation peut s'arrêter à
// un pixel du bord.
const EDGE = 2

// Les positions d'aimantation de la rangée : le bord gauche de chaque carte **visible** (une carte masquée, `display: none`,
// n'a pas de largeur et ne compte pas), moins le `scroll-padding` de la rangée, qui est la marge où la carte s'arrête.
function snapPositions(rail: HTMLElement) {
  const padding = Number.parseFloat(getComputedStyle(rail).scrollPaddingLeft)
  const railLeft = rail.getBoundingClientRect().left
  return Array.from(rail.children)
    .filter((child) => child instanceof HTMLElement && child.offsetWidth > 0)
    .map(
      (child) =>
        child.getBoundingClientRect().left -
        railLeft +
        rail.scrollLeft -
        (Number.isNaN(padding) ? 0 : padding)
    )
}

// Les boutons « précédent » / « suivant » d'une rangée qui défile (le carousel mobile des biens similaires, une rangée
// `overflow-x-auto` aimantée en CSS) : le défilement d'**une carte** à la fois, et l'état des deux boutons.
//
// - `attach` : à passer en `ref` de la rangée (un **ref callback** : la rangée peut apparaître après le premier rendu,
//   quand la liste arrive) ;
// - `previous` / `next` : vont à la position d'aimantation d'avant ou d'après (la dernière est le bout de la rangée, même si
//   la carte n'a pas la place de s'y aligner) ; en douceur, sans mouvement sous `prefers-reduced-motion` ;
// - `canPrevious` / `canNext` : faux au début et à la fin de la rangée, ou tant qu'elle n'a rien à faire défiler (dès `sm`,
//   la rangée est une grille). Mis à jour par le défilement (au doigt comme par les boutons) et par le redimensionnement.
export function useScrollRail<T extends HTMLElement = HTMLElement>() {
  const [rail, setRail] = useState<T | null>(null)
  const [state, setState] = useState({ canPrevious: false, canNext: false })
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!rail) return
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth
      const canPrevious = rail.scrollLeft > EDGE
      const canNext = rail.scrollLeft < max - EDGE
      // Pas de rendu quand rien ne change : le défilement émet un événement par image.
      setState((current) =>
        current.canPrevious === canPrevious && current.canNext === canNext
          ? current
          : { canPrevious, canNext }
      )
    }
    update()
    rail.addEventListener("scroll", update, { passive: true })
    // Un changement de largeur (rotation, passage à `sm`) change ce qu'il reste à défiler.
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    observer?.observe(rail)
    return () => {
      rail.removeEventListener("scroll", update)
      observer?.disconnect()
    }
  }, [rail])

  const scrollByCard = useCallback(
    (direction: 1 | -1) => {
      if (!rail) return
      const positions = snapPositions(rail)
      const max = rail.scrollWidth - rail.clientWidth
      const current = rail.scrollLeft
      const target =
        direction === 1
          ? positions.find((position) => position > current + EDGE)
          : positions.findLast((position) => position < current - EDGE)
      // Sans carte plus loin, le bout de la rangée.
      const left = Math.min(
        max,
        Math.max(0, target ?? (direction === 1 ? max : 0))
      )
      rail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" })
    },
    [rail, reducedMotion]
  )

  const previous = useCallback(() => scrollByCard(-1), [scrollByCard])
  const next = useCallback(() => scrollByCard(1), [scrollByCard])

  return { attach: setRail, previous, next, ...state }
}
