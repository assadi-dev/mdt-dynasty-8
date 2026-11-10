"use client"

import { useCallback } from "react"

import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { AssignEmployeeZonesModal } from "../components/modal/assign-employee-zones-modal"

// Ouvre la fenêtre « Affecter à un secteur » : **une seule fenêtre**, partagée par l'action de ligne (un employé) et
// l'action groupée de la barre de sélection (plusieurs). `onAssigned` s'exécute une fois l'affectation modifiée (la
// sélection se vide). Un choix dans un menu : 480 px (`md`), et un faux clic à côté ne la ferme pas.
export function useAssignEmployeeZonesModal() {
  const { open } = useModalController()

  return useCallback(
    (employees: Employee[], onAssigned?: () => void) =>
      open({
        components: (
          <AssignEmployeeZonesModal
            employees={employees}
            onAssigned={onAssigned}
          />
        ),
        size: "md",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
