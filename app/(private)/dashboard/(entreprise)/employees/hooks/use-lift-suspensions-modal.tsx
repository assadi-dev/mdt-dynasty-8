"use client"

import { useCallback } from "react"

import { useModalController } from "@/hooks/use-modal-controller"

import { LiftSuspensionsModal } from "../components/modal/lift-suspensions-modal"
import type { EmployeeAccountTarget } from "../types/employee"

// Ouvre la confirmation « Lever la suspension » : **une seule fenêtre**, partagée par l'action de
// ligne (un employé) et l'action groupée de la barre de sélection (plusieurs). `onLifted` s'exécute
// une fois les suspensions levées (la sélection se vide). Une confirmation, pas une alerte : lever ne
// détruit rien, la fenêtre se ferme donc aussi par un clic à côté.
export function useLiftSuspensionsModal() {
  const { open } = useModalController()

  return useCallback(
    (employees: EmployeeAccountTarget[], onLifted?: () => void) =>
      open({
        components: (
          <LiftSuspensionsModal employees={employees} onLifted={onLifted} />
        ),
        size: "md",
      }),
    [open]
  )
}
