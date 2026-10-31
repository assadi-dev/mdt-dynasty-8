"use client"

import { useCallback } from "react"

import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeEmployeeRoleModal } from "../components/modal/change-employee-role-modal"
import type { EmployeeAccountTarget } from "../types/employee"

// Ouvre la fenêtre « Attribuer un grade » : **une seule fenêtre**, partagée par l'action de ligne (un
// employé) et l'action groupée de la sélection (plusieurs, page Comptes). `onChanged` s'exécute une fois
// les grades attribués (la sélection se vide). Un formulaire d'un seul champ : 480 px (`md`), et un
// faux clic à côté ne le ferme pas.
export function useChangeEmployeeRoleModal() {
  const { open } = useModalController()

  return useCallback(
    (employees: EmployeeAccountTarget[], onChanged?: () => void) =>
      open({
        components: (
          <ChangeEmployeeRoleModal
            employees={employees}
            onChanged={onChanged}
          />
        ),
        size: "md",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
