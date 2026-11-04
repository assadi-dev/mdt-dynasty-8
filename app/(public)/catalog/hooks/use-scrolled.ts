"use client"

import { useSyncExternalStore } from "react"

function subscribe(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true })
  return () => window.removeEventListener("scroll", callback)
}

// La page a-t-elle défilé au-delà de `threshold` ? Faux côté serveur. Même principe que
// `components/shared/DashboardLayout/hooks/use-scrolled.ts` (back-office), dupliqué ici
// plutôt que partagé : seuil différent (la navbar du catalogue se réduit plus tard que la
// topbar du BO) et domaines distincts.
export function useScrolled(threshold = 24) {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > threshold,
    () => false
  )
}
