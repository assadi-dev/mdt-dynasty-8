"use client"

import { parseAsString, useQueryState } from "nuqs"
import { useCallback, useState } from "react"

export const EMPLOYEE_PANEL_ID = "employee-detail"

// L'avatar et le nom d'une ligne, qui ouvrent le panneau : l'id sert à leur rendre le focus à la
// fermeture.
export const employeeTriggerId = (employeeId: string) =>
  `employee-open-${employeeId}`

// Le panneau de détail de la page Employés : l'employé affiché est dans l'URL (`?employee=<id>`),
// comme l'état de la liste — un lien, un rechargement ou le bouton retour le rouvrent. `interacted`
// dit que l'utilisateur l'a ouvert lui-même : le panneau prend alors le focus (un lien ouvert tel
// quel ne le vole pas à la page).
export function useEmployeePanel() {
  const [id, setId] = useQueryState("employee", parseAsString)
  const [interacted, setInteracted] = useState(false)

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

  return { id, interacted, open, close }
}
