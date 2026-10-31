"use client"

import { parseAsString, useQueryState } from "nuqs"
import { useCallback, useState } from "react"

import { useMediaQuery } from "@/hooks/use-media-query"

export const DECORATOR_PANEL_ID = "decorator-detail"

// Le panneau n'existe qu'à partir de `sm` (40 rem) : en vue mobile il n'y a pas de place à côté du tableau.
export const DECORATOR_PANEL_MEDIA = "(min-width: 40rem)"

// L'avatar et le nom d'une ligne, qui ouvrent le panneau : l'id sert à leur rendre le focus à la fermeture.
export const decoratorTriggerId = (decoratorId: string) =>
  `decorator-open-${decoratorId}`

// Le panneau de détail de la page Décorateurs, comme celui des Employés : le décorateur affiché est dans
// l'URL (`?decorator=<id>`) — un lien, un rechargement ou le bouton retour le rouvrent. `interacted` dit que
// l'utilisateur l'a ouvert lui-même : le panneau prend alors le focus. Hors de la vue large (`enabled` faux),
// le panneau est désactivé et les lignes ne sont pas des boutons.
export function useDecoratorPanel() {
  const enabled = useMediaQuery(DECORATOR_PANEL_MEDIA)
  const [urlId, setId] = useQueryState("decorator", parseAsString)
  const [interacted, setInteracted] = useState(false)
  const id = enabled ? urlId : null

  const open = useCallback(
    (decoratorId: string) => {
      setInteracted(true)
      void setId(decoratorId)
    },
    [setId]
  )

  const close = useCallback(() => {
    // Le focus retourne sur l'avatar qui l'avait ouvert, avant que la croix ne disparaisse.
    if (id) document.getElementById(decoratorTriggerId(id))?.focus()
    void setId(null)
  }, [id, setId])

  return { enabled, id, interacted, open, close }
}
