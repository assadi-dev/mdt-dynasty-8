"use client"

import { useAnimate, useReducedMotion } from "motion/react"
import { useEffect } from "react"

// Les positions successives de la secousse, en pixels : un aller-retour qui s'amortit.
export const SHAKE_KEYFRAMES = [0, -10, 10, -7, 7, -3, 0]

// Secoue un élément (le plus souvent un formulaire) à chaque refus du serveur, comme le formulaire de
// connexion. Se pose sur l'élément par `ref`, avec le message d'erreur en paramètre :
//
//   const shake = useShakeOnError<HTMLFormElement>(serverError)
//   <form ref={shake}>…</form>
//
// `error` doit repasser par `null` entre deux refus (une mutation le fait au début de chaque envoi) :
// deux refus identiques de suite déclenchent bien deux secousses. Sous `prefers-reduced-motion`, rien ne
// bouge : l'alerte (`ServerErrorAlert`) suffit.
export function useShakeOnError<T extends HTMLElement>(error: string | null) {
  const reducedMotion = useReducedMotion()
  const [scope, animate] = useAnimate<T>()

  useEffect(() => {
    if (!error || reducedMotion || !scope.current) return
    animate(
      scope.current,
      { x: SHAKE_KEYFRAMES },
      { duration: 0.5, ease: "easeOut" }
    )
  }, [error, reducedMotion, animate, scope])

  return scope
}
