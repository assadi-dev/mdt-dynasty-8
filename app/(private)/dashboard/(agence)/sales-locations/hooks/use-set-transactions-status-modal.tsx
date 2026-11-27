"use client"

import { useCallback } from "react"

import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { SetTransactionsStatusModal } from "../components/modal/set-transactions-status-modal"

// Ouvre la fenêtre « Changer le statut » : **une seule fenêtre**, partagée par la pastille d'une ligne (une
// transaction) et l'action groupée de la barre de sélection (plusieurs). `onUpdated` s'exécute une fois les statuts
// changés (la sélection se vide). Un choix dans une liste : 480 px (`md`), un faux clic à côté ne la ferme pas, et
// elle défile sur un petit écran.
export function useSetTransactionsStatusModal() {
  const { open } = useModalController()

  return useCallback(
    (transactions: Transaction[], onUpdated?: () => void) =>
      open({
        components: (
          <SetTransactionsStatusModal
            transactions={transactions}
            onUpdated={onUpdated}
          />
        ),
        size: "md",
        disablePointerDismissal: true,
        contentClassName: "max-h-[calc(100dvh-2rem)] overflow-y-auto",
      }),
    [open]
  )
}
