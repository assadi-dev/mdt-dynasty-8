"use client"

import { useState } from "react"

import { freshIds } from "../photo-rules"

// Les vignettes qui apparaissent avec ce rendu, chacune avec son retard d'entrée (en secondes) : la
// première tout de suite, puis une de plus tous les `step`. C'est ce qui échelonne l'arrivée d'un lot
// de photos (ou d'une page).
//
// « Apparaît » veut dire qu'elle n'était pas affichée au rendu d'avant : une vignette que Swapy ou
// React déplace d'un emplacement à l'autre (elle est recréée, mais c'est la même photo) n'est pas
// neuve, et ne rejoue pas son entrée. Le premier rendu compte tout comme neuf.
//
// Un retard n'est lu qu'au montage de la vignette ; les rendus suivants le gardent sans effet.
export function useEnterStagger(ids: readonly string[], step: number) {
  const key = ids.join("\n")
  const [state, setState] = useState({ key, ids, fresh: [...ids] })

  let fresh = state.fresh
  if (state.key !== key) {
    fresh = freshIds(state.ids, ids)
    setState({ key, ids, fresh })
  }

  return new Map(fresh.map((id, rank) => [id, rank * step]))
}
