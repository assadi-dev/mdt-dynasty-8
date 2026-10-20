"use client"

import { useSyncExternalStore } from "react"

// Vrai tant que la requête média correspond (« (min-width: 40rem) »), et ça suit : redimensionner la
// fenêtre ou tourner l'écran remet le composant à jour. C'est une valeur lue dans le navigateur
// (`useSyncExternalStore`), pas un état recopié dans un effet : pas de rendu avec une valeur périmée.
//
// Côté serveur (et au premier rendu d'hydratation) le navigateur n'existe pas : le hook rend
// `defaultValue`, puis la vraie valeur dès l'hydratation. Pour une mise en page mobile d'abord, le
// défaut `false` est la valeur « petit écran ».
//
// Pour suivre un seuil de Tailwind, écrire la requête en `rem` comme lui (`sm` = 40rem) : les deux
// bascules ont alors lieu au même pixel.
export function useMediaQuery(query: string, defaultValue = false) {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => {}
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () =>
      typeof window.matchMedia === "function"
        ? window.matchMedia(query).matches
        : defaultValue,
    () => defaultValue
  )
}
