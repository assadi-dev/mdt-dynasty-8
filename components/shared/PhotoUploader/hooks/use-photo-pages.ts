"use client"

import { useState } from "react"

import { pageOf } from "../photo-rules"

// La galerie se montre par pages (la maquette : deux rangées pleines). Ce hook tient la page affichée et
// suit la liste et la taille de page :
// - une photo ajoutée amène sur sa page (sinon un lot déposé arriverait hors de l'écran) ;
// - une liste qui raccourcit ramène à la dernière page qui existe ;
// - un simple changement d'ordre garde la page ;
// - une taille de page qui change (la fenêtre passe le seuil `sm`) garde visible la première photo
//   affichée : de 6 par page à 4, la page 2 (photos 7 à 12) devient la page 2 (photos 5 à 8).
//
// La page se corrige pendant le rendu (la valeur dérivée de la liste, comme le documente React) : pas
// d'effet, donc pas de rendu intermédiaire avec une page qui n'existe plus.
export function usePhotoPages({
  ids,
  pageSize,
}: {
  ids: readonly string[]
  pageSize: number
}) {
  const key = ids.join("\n")
  const [state, setState] = useState({ key, ids, page: 0, size: pageSize })
  const pageCount = Math.max(1, Math.ceil(ids.length / pageSize))
  const clamp = (page: number) => Math.min(Math.max(page, 0), pageCount - 1)

  let page = state.page
  if (state.size !== pageSize) {
    page = pageOf(state.page * state.size, pageSize)
  }
  if (state.key !== key) {
    const added = ids.findIndex((id) => !state.ids.includes(id))
    if (added !== -1 && ids.length > state.ids.length) {
      page = pageOf(added, pageSize)
    }
  }
  page = clamp(page)
  if (state.key !== key || state.size !== pageSize) {
    setState({ key, ids, page, size: pageSize })
  }

  return {
    page,
    pageCount,
    hasPrevious: page > 0,
    hasNext: page < pageCount - 1,
    previous: () =>
      setState((current) => ({ ...current, page: clamp(page - 1) })),
    next: () => setState((current) => ({ ...current, page: clamp(page + 1) })),
    // Montre la page d'une position (à partir de 0) : le clavier y suit la photo qu'il vient de décaler.
    show: (index: number) =>
      setState((current) => ({
        ...current,
        page: clamp(pageOf(index, pageSize)),
      })),
  }
}
