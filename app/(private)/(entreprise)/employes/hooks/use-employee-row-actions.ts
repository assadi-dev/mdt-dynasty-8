"use client"

import { useMemo } from "react"

import type { Employee } from "@/features/employees/dto/schema"

// Les actions du menu « ⋯ » d'une ligne. **Pas encore branchées** : elles ne font rien. Chacune
// ouvrira sa fenêtre (`useModalController`) puis appellera la mutation de la ressource :
// `changePassword` (mot de passe temporaire, montré une seule fois), `edit` (la fiche), `remove`
// (confirmation) et `suspend` (motif et durée, avec la page Comptes). Mêmes noms que les actions
// groupées de `use-employees-selection-actions.ts`, qui reçoivent une liste là où celles-ci
// reçoivent un employé.
export function useEmployeeRowActions() {
  return useMemo(
    () => ({
      changePassword: (_employee: Employee) => {},
      edit: (_employee: Employee) => {},
      remove: (_employee: Employee) => {},
      suspend: (_employee: Employee) => {},
    }),
    []
  )
}

export type EmployeeRowActions = ReturnType<typeof useEmployeeRowActions>
