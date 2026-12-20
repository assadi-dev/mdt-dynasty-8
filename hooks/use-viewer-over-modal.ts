"use client"

import { useEffect, useRef } from "react"

import { useModalLock } from "@/hooks/use-modal-lock"

const ARROWS = new Set(["ArrowLeft", "ArrowRight"])

// Une visionneuse plein écran (`react-photo-view`) ouverte depuis une fenêtre se pose sur la page, **hors de la
// fenêtre**, qui garde le focus et reçoit les touches avant elle. Tant qu'elle est ouverte :
//  - la fenêtre est verrouillée : un clic sur le fond de la visionneuse ne la ferme pas ;
//  - **Échap** est pris en phase de capture et ne descend pas : seule la visionneuse se ferme ;
//  - **les flèches**, que la fenêtre (Base UI) arrête avant qu'elles remontent à la visionneuse, sont réémises sur
//    `window`, où elle les écoute.
export function useViewerOverModal(isOpen: boolean, close: () => void) {
  useModalLock(isOpen)

  // La dernière fonction reçue, sans réabonner l'écoute à chaque rendu.
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })

  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation()
        closeRef.current()
        return
      }
      // Une flèche qui ne vient pas d'un élément de la page (la nôtre, adressée à `window`, comprise) arrive déjà
      // à la visionneuse : rien à faire.
      if (!ARROWS.has(event.key) || !(event.target instanceof Node)) return
      event.stopPropagation()
      window.dispatchEvent(new KeyboardEvent("keydown", { key: event.key }))
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [isOpen])
}
