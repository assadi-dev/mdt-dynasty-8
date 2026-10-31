"use client"

import { useCallback } from "react"

import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteEmployeesModal } from "../components/modal/delete-employees-modal"
import type { EmployeeAccountTarget } from "../types/employee"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », un employé) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation
// qui interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteEmployeesModal() {
  const { open } = useModalController()

  return useCallback(
    (employees: EmployeeAccountTarget[], onDeleted?: () => void) =>
      open({
        components: (
          <DeleteEmployeesModal employees={employees} onDeleted={onDeleted} />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
