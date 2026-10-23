"use client"

import { useEffect, useRef } from "react"

import { arrangeBy, revokePhotoUrl, swapAt } from "../photo-rules"
import type { PhotoItem } from "../types"

// Les opérations sur la liste des photos : ajouter, retirer, ordonner, déplacer d'un cran. La liste
// appartient au parent (`value` / `onChange`, un champ de formulaire par exemple) ; ce hook ne garde rien
// et ne fait que calculer la liste suivante.
//
// Une opération part toujours de la dernière liste connue, pas de celle du rendu où son écouteur a été
// créé : deux retraits dont les animations finissent à des moments différents (ou deux lots qui se
// suivent) ne doivent pas se marcher dessus et ressusciter une photo.
export function usePhotoList({
  value,
  onChange,
}: {
  value: PhotoItem[]
  onChange: (photos: PhotoItem[]) => void
}) {
  const latest = useRef(value)
  // À chaque rendu, la liste du parent reprend la main (il a pu refuser un changement).
  useEffect(() => {
    latest.current = value
  })

  function commit(next: PhotoItem[]) {
    latest.current = next
    onChange(next)
  }

  // À la suite des photos déjà là : la première de la liste est la couverture du bien.
  function add(added: PhotoItem[]) {
    if (added.length > 0) commit([...latest.current, ...added])
  }

  // L'aperçu local d'une photo retirée est libéré : plus rien ne l'affiche.
  function remove(id: string) {
    const removed = latest.current.find((photo) => photo.id === id)
    if (!removed) return
    revokePhotoUrl(removed)
    commit(latest.current.filter((photo) => photo.id !== id))
  }

  // `order` : les ids dans le nouvel ordre (un glissement).
  function reorder(order: string[]) {
    commit(arrangeBy(latest.current, order))
  }

  // Une photo d'un cran vers le début (`-1`) ou la fin (`1`), par échange avec sa voisine : c'est ce que
  // fait le glisser-déposer, au clavier. Rend sa nouvelle position (à partir de 0), ou `null` si elle est
  // déjà au bout.
  function move(id: string, offset: -1 | 1) {
    const list = latest.current
    const from = list.findIndex((photo) => photo.id === id)
    const to = from + offset
    if (from === -1 || to < 0 || to >= list.length) return null
    commit(swapAt(list, from, to))
    return to
  }

  return { add, remove, reorder, move }
}
