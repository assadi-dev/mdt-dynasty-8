"use client"

import { createSwapy, type Swapy } from "swapy"
import { useEffect, useEffectEvent, useRef } from "react"

import { orderFromSlots } from "../photo-rules"

// Le glisser-déposer de la galerie, par Swapy : on attrape une photo et on la promène, elle échange sa
// place avec chaque photo qu'elle survole (`swapMode: "hover"`, au fil du glissement). Swapy fait
// l'animation ; c'est React qui déplace les éléments (`manualSwap`),
// à partir de la liste du parent, seule source de l'ordre.
//
// Le hook rend `containerRef`, à poser sur le conteneur des emplacements (`data-swapy-slot`, qui portent
// chacun une photo `data-swapy-item`). Sans photo, ou avec une seule, il n'y a rien à échanger : le
// glissement est désactivé.
//
// Un glissement ne rend que l'ordre (`onReorder`, les ids dans le nouvel ordre). Dès que la liste change (photo
// ajoutée ou retirée, ordre posé par le clavier, **ou ordre produit par un glissement**), Swapy relit le DOM :
// `update()`. Un glissement n'échappe pas à la règle : React range chaque photo dans son nouvel emplacement en
// recréant son élément, et Swapy garde l'ancien, qui n'est plus dans la page ; sans relecture, le glissement
// suivant ne trouve plus rien à saisir. Pendant un glissement, Swapy ne se relit pas (il en interromprait le
// geste) : il le fait à son terme (`onSwapEnd`).
export function useSwapySort({
  ids,
  onReorder,
  enabled = true,
}: {
  ids: readonly string[]
  onReorder: (order: string[]) => void
  enabled?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const swapyRef = useRef<Swapy | null>(null)
  const knownOrder = useRef(ids.join("\n"))
  // Un glissement est en cours.
  const dragging = useRef(false)
  // Au moins un échange a eu lieu pendant le glissement : Swapy doit se relire à son terme.
  const swapped = useRef(false)
  // La relecture de fin de glissement, en attente d'une image d'animation (React a alors rendu l'ordre).
  const queuedUpdate = useRef(0)

  const emitOrder = useEffectEvent(onReorder)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const swapy = createSwapy(container, {
      manualSwap: true,
      // L'échange se fait au survol, pendant le glissement (pas au lâcher).
      swapMode: "hover",
      animation: "dynamic",
      autoScrollOnDrag: true,
      // Sur un écran tactile, un glissement immédiat gênerait le défilement : il faut maintenir.
      dragOnHold: isCoarsePointer(),
    })
    swapy.onSwapStart(() => {
      dragging.current = true
    })
    swapy.onSwap((event) => {
      swapped.current = true
      emitOrder(orderFromSlots(event.newSlotItemMap.asArray))
    })
    swapy.onSwapEnd(() => {
      dragging.current = false
      if (!swapped.current) return
      swapped.current = false
      // Après le rendu de React, pas pendant la fin du glissement de Swapy.
      queuedUpdate.current = requestAnimationFrame(() => {
        queuedUpdate.current = 0
        swapyRef.current?.update()
      })
    })
    swapyRef.current = swapy
    return () => {
      cancelAnimationFrame(queuedUpdate.current)
      queuedUpdate.current = 0
      dragging.current = false
      swapped.current = false
      swapy.destroy()
      swapyRef.current = null
    }
  }, [])

  // Posé après la création (les effets d'un même rendu se suivent), et à chaque changement.
  useEffect(() => {
    swapyRef.current?.enable(enabled)
  }, [enabled])

  useEffect(() => {
    const order = ids.join("\n")
    if (order === knownOrder.current) return
    knownOrder.current = order
    // Pendant un glissement, la relecture attend son terme (`onSwapEnd`).
    if (dragging.current) return
    // Celle de fin de glissement, si elle est en attente, est faite par celle-ci.
    cancelAnimationFrame(queuedUpdate.current)
    queuedUpdate.current = 0
    swapyRef.current?.update()
  }, [ids])

  return { containerRef }
}

function isCoarsePointer() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  )
}
