"use client"

import { useCallback } from "react"

import type { Tax } from "@/features/taxes/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteTaxesModal } from "../components/modal/delete-taxes-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », une taxe) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation
// qui interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteTaxesModal() {
  const { open } = useModalController()

  return useCallback(
    (taxes: Tax[], onDeleted?: () => void) =>
      open({
        components: <DeleteTaxesModal taxes={taxes} onDeleted={onDeleted} />,
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
