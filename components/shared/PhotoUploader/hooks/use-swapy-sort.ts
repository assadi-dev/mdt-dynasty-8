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
// Un glissement ne rend que l'ordre (`onReorder`, les ids dans le nouvel ordre). Quand la liste change
// autrement (photo ajoutée, retirée, ordre posé par le clavier), Swapy relit le DOM : `update()`.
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
  // L'ordre qu'un glissement vient de produire : Swapy le connaît déjà, il n'a pas à se relire.
  const draggedOrder = useRef<string | null>(null)
  const knownOrder = useRef(ids.join("\n"))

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
    swapy.onSwap((event) => {
      const order = orderFromSlots(event.newSlotItemMap.asArray)
      draggedOrder.current = order.join("\n")
      emitOrder(order)
    })
    swapyRef.current = swapy
    return () => {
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
    if (order !== draggedOrder.current) swapyRef.current?.update()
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
