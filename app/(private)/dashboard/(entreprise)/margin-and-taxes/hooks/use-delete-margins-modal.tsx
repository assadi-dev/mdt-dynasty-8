"use client"

import { useCallback } from "react"

import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteMarginsModal } from "../components/modal/delete-margins-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », une marge) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation
// qui interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteMarginsModal() {
  const { open } = useModalController()

  return useCallback(
    (margins: TransactionType[], onDeleted?: () => void) =>
      open({
        components: (
          <DeleteMarginsModal margins={margins} onDeleted={onDeleted} />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
