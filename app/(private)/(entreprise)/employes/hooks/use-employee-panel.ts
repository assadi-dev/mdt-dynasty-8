"use client"

import { parseAsString, useQueryState } from "nuqs"
import { useCallback, useState } from "react"

import { useMediaQuery } from "@/hooks/use-media-query"

export const EMPLOYEE_PANEL_ID = "employee-detail"

// Le panneau n'existe qu'à partir de `sm` (40 rem, le seuil de Tailwind) : en vue mobile il n'y a
// pas de place à côté du tableau. La requête est lue dans le navigateur (`matchMedia`), pas déduite
// de la classe CSS : le composant sait s'il doit se rendre.
export const EMPLOYEE_PANEL_MEDIA = "(min-width: 40rem)"

// L'avatar et le nom d'une ligne, qui ouvrent le panneau : l'id sert à leur rendre le focus à la
// fermeture.
export const employeeTriggerId = (employeeId: string) =>
  `employee-open-${employeeId}`

// Le panneau de détail de la page Employés : l'employé affiché est dans l'URL (`?employee=<id>`),
// comme l'état de la liste — un lien, un rechargement ou le bouton retour le rouvrent. `interacted`
// dit que l'utilisateur l'a ouvert lui-même : le panneau prend alors le focus (un lien ouvert tel
// quel ne le vole pas à la page).
//
// Hors de la vue large (`enabled` faux), le panneau est **désactivé** : aucun employé n'est affiché
// (`id` est `null`, même si l'URL en porte un : elle reprend effet quand l'écran s'élargit), et
// `enabled` dit à la page de ne pas faire des lignes des boutons.
export function useEmployeePanel() {
  const enabled = useMediaQuery(EMPLOYEE_PANEL_MEDIA)
  const [urlId, setId] = useQueryState("employee", parseAsString)
  const [interacted, setInteracted] = useState(false)
  const id = enabled ? urlId : null

  const open = useCallback(
    (employeeId: string) => {
      setInteracted(true)
      void setId(employeeId)
    },
    [setId]
  )

  const close = useCallback(() => {
    // Le focus retourne sur l'avatar qui l'avait ouvert, avant que la croix ne disparaisse.
    if (id) document.getElementById(employeeTriggerId(id))?.focus()
    void setId(null)
  }, [id, setId])

  return { enabled, id, interacted, open, close }
}
