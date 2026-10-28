"use client"

import { useMemo } from "react"

import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeEmployeeRoleModal } from "../components/modal/change-employee-role-modal"
import { EditEmployeeModal } from "../components/modal/edit-employee-modal"
import type { EmployeeAbilities } from "../types/employee"
import { useDeleteEmployeesModal } from "./use-delete-employees-modal"
import { useLiftSuspensionsModal } from "./use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "./use-suspend-employees-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre « Modifier la fiche », `changeRole`
// la fenêtre « Attribuer un grade » (le grade actuel et la liste des autres), `remove` la
// confirmation de suppression, `suspend` la fenêtre « Suspendre » (début, fin ou durée
// indéterminée, motif) et `lift` la confirmation « Lever la suspension » : `remove`, `suspend` et `lift` sont
// les mêmes fenêtres que celles des actions groupées de la sélection ; le panneau de détail appelle
// aussi `edit` et `remove`.
// Mêmes noms que les actions groupées de `use-employees-selection-actions.tsx`, qui reçoivent une
// liste là où celles-ci reçoivent un employé.
export function useEmployeeRowActions({
  abilities,
}: {
  abilities: EmployeeAbilities
}) {
  const { open } = useModalController()
  const requestDelete = useDeleteEmployeesModal()
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const { canChangeRole } = abilities

  return useMemo(
    () => ({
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
      // Un formulaire d'un seul champ : 480 px (`md`) suffisent, et un faux clic à côté ne le ferme
      // pas, comme les autres formulaires.
      changeRole: (employee: Employee) =>
        open({
          components: <ChangeEmployeeRoleModal employee={employee} />,
          size: "md",
          disablePointerDismissal: true,
        }),
      // `onDeleted` : ce qui suit la suppression (le panneau de détail se ferme).
      remove: (employee: Employee, onDeleted?: () => void) =>
        requestDelete([employee], onDeleted),
      suspend: (employee: Employee) => requestSuspend([employee]),
      lift: (employee: Employee) => requestLift([employee]),
    }),
    [open, requestDelete, requestSuspend, requestLift, canChangeRole]
  )
}

export type EmployeeRowActions = ReturnType<typeof useEmployeeRowActions>
