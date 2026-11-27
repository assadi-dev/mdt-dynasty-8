"use client"

import { useMemo } from "react"

import {
  CHANGE_PROFILE_PHOTO_MODAL,
  ChangeProfilePhotoModal,
} from "@/app/(private)/profil/components/modal/change-profile-photo-modal"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName } from "@/lib/full-name"

import { EditEmployeeModal } from "../components/modal/edit-employee-modal"
import type { EmployeeAbilities } from "../types/employee"
import { useAssignEmployeeZonesModal } from "./use-assign-employee-zones-modal"
import { useChangeEmployeeRoleModal } from "./use-change-employee-role-modal"
import { useDeleteEmployeesModal } from "./use-delete-employees-modal"
import { useLiftSuspensionsModal } from "./use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "./use-suspend-employees-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre « Modifier la fiche », `changeRole`
// la fenêtre « Attribuer un grade » (le grade actuel et la liste des autres), `assignZone` la fenêtre « Affecter à un
// secteur » (les secteurs actuels de l'employé, à modifier : la même que l'action groupée), `changePhoto` la fenêtre
// « Changer la photo » (carré 1:1, **jamais en action groupée**), `remove` la
// confirmation de suppression, `suspend` la fenêtre « Suspendre » (début, fin ou durée
// indéterminée, motif) et `lift` la confirmation « Lever la suspension » : `remove`, `suspend` et `lift` sont
// les mêmes fenêtres que celles des actions groupées de la sélection ; le panneau de détail n'appelle que
// `changePhoto` (la pastille du portrait : il n'a plus de pied « Modifier » / « Supprimer »).
// Mêmes noms que les actions groupées de `use-employees-selection-actions.tsx`, qui reçoivent une
// liste là où celles-ci reçoivent un employé.
export function useEmployeeRowActions({
  abilities,
  onRemoved,
}: {
  abilities: EmployeeAbilities
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
}) {
  const { open } = useModalController()
  const requestDelete = useDeleteEmployeesModal()
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const requestChangeRole = useChangeEmployeeRoleModal()
  const requestAssignZone = useAssignEmployeeZonesModal()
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
      changeRole: (employee: Employee) => requestChangeRole([employee]),
      assignZone: (employee: Employee) => requestAssignZone([employee]),
      // La fenêtre de « Mon profil », sur la fiche de la ligne : même envoi dans `photos/employees/`, même route
      // (`PATCH /employee/[id]/photo`, qui exige `employee:update-photo` et un rang inférieur, sauf le rôle
      // système) ; l'ancienne photo est supprimée par le service.
      changePhoto: (employee: Employee) =>
        open({
          components: (
            <ChangeProfilePhotoModal
              employeeId={employee.id}
              name={toFullName(employee)}
              photoUrl={employee.photoUrl}
              title={EMPLOYEE.photoModal.titleRow}
            />
          ),
          ...CHANGE_PROFILE_PHOTO_MODAL,
        }),
      remove: (employee: Employee) =>
        requestDelete([employee], () => onRemoved?.(employee.id)),
      suspend: (employee: Employee) => requestSuspend([employee]),
      lift: (employee: Employee) => requestLift([employee]),
    }),
    [
      open,
      requestDelete,
      requestSuspend,
      requestLift,
      requestChangeRole,
      requestAssignZone,
      canChangeRole,
      onRemoved,
    ]
  )
}

export type EmployeeRowActions = ReturnType<typeof useEmployeeRowActions>
