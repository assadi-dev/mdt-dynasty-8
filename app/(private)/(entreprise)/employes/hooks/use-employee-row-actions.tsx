"use client"

import { useMemo } from "react"

import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { EditEmployeeModal } from "../components/modal/edit-employee-modal"
import type { EmployeeAbilities } from "../types/employee"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre « Modifier la fiche » ; les trois
// autres **ne sont pas encore branchées** : elles ne font rien. Elles ouvriront leur fenêtre
// (`useModalController`) puis appelleront la mutation de la ressource : `changePassword` (mot de
// passe temporaire, montré une seule fois), `remove` (confirmation) et `suspend` (motif et durée,
// avec la page Comptes). Mêmes noms que les actions groupées de `use-employees-selection-actions.ts`,
// qui reçoivent une liste là où celles-ci reçoivent un employé.
export function useEmployeeRowActions({
  abilities,
}: {
  abilities: EmployeeAbilities
}) {
  const { open } = useModalController()
  const { canChangeRole } = abilities

  return useMemo(
    () => ({
      changePassword: (_employee: Employee) => {},
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de
      // large (maquette `tZBT8`), un peu plus que `lg`.
      edit: (employee: Employee) =>
        open({
          components: (
            <EditEmployeeModal
              employee={employee}
              canChangeRole={canChangeRole}
            />
          ),
          size: "lg",
          contentClassName: "sm:max-w-[560px]",
          disablePointerDismissal: true,
        }),
      remove: (_employee: Employee) => {},
      suspend: (_employee: Employee) => {},
    }),
    [open, canChangeRole]
  )
}

export type EmployeeRowActions = ReturnType<typeof useEmployeeRowActions>
