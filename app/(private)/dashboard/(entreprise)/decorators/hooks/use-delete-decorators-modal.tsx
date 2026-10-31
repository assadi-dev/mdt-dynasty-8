"use client"

import { useCallback } from "react"

import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteDecoratorsModal } from "../components/modal/delete-decorators-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », un décorateur), le pied du panneau de détail et l'action groupée de la barre de sélection
// (plusieurs). `onDeleted` s'exécute une fois la suppression faite (la sélection se vide, le panneau se
// ferme). `alertdialog` : une confirmation qui interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteDecoratorsModal() {
  const { open } = useModalController()

  return useCallback(
    (decorators: Decorator[], onDeleted?: () => void) =>
      open({
        components: (
          <DeleteDecoratorsModal
            decorators={decorators}
            onDeleted={onDeleted}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
