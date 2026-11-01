"use client"

import { useCallback } from "react"

import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteTransactionsModal } from "../components/modal/delete-transactions-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », une transaction) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation qui
// interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteTransactionsModal() {
  const { open } = useModalController()

  return useCallback(
    (transactions: Transaction[], onDeleted?: () => void) =>
      open({
        components: (
          <DeleteTransactionsModal
            transactions={transactions}
            onDeleted={onDeleted}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
