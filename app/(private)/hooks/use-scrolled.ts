"use client"

import { useSyncExternalStore } from "react"

// Au-delà de ce seuil (px), la topbar passe en verre dépoli.
const SCROLL_THRESHOLD = 8

function subscribe(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true })
  return () => window.removeEventListener("scroll", callback)
}

// La page a-t-elle défilé ? Faux côté serveur.
export function useScrolled() {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > SCROLL_THRESHOLD,
    () => false
  )
}
