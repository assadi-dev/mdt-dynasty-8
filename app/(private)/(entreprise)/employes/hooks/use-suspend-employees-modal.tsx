"use client"

import { useCallback } from "react"

import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { SuspendEmployeesModal } from "../components/modal/suspend-employees-modal"

// Ouvre la fenêtre « Suspendre » : **une seule fenêtre**, partagée par l'action de ligne (un
// employé) et l'action groupée de la barre de sélection (plusieurs). `onSuspended` s'exécute une
// fois la suspension faite (la sélection se vide). Un formulaire ne se ferme pas par un faux clic à
// côté : la saisie serait perdue. 560 px de large, comme « Modifier la fiche ».
export function useSuspendEmployeesModal() {
  const { open } = useModalController()

  return useCallback(
    (employees: Employee[], onSuspended?: () => void) =>
      open({
        components: (
          <SuspendEmployeesModal
            employees={employees}
            onSuspended={onSuspended}
          />
        ),
        size: "lg",
        contentClassName: "sm:max-w-[560px]",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
