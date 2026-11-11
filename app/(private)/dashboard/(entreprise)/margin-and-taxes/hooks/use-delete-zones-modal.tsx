"use client"

import { useCallback } from "react"

import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteZonesModal } from "../components/modal/delete-zones-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », un secteur) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation
// qui interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteZonesModal() {
  const { open } = useModalController()

  return useCallback(
    (zones: ZoneWithUsage[], onDeleted?: () => void) =>
      open({
        components: <DeleteZonesModal zones={zones} onDeleted={onDeleted} />,
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
