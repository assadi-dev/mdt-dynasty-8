"use client"

import { useState } from "react"

// Un numéro qui augmente à chaque fois que `value` change : 0 au premier rendu, puis 1, 2… Posé en `key` d'un texte,
// il le remonte à chaque changement, ce qui rejoue son animation CSS d'apparition ; à 0, l'élément n'a pas à
// s'animer (il vient d'arriver avec la page). L'état se règle pendant le rendu, sans effet
// (https://react.dev/learn/you-might-not-need-an-effect).
export function useChangeVersion(value: string) {
  const [state, setState] = useState({ value, version: 0 })
  if (state.value !== value) {
    const next = { value, version: state.version + 1 }
    setState(next)
    return next.version
  }
  return state.version
}
