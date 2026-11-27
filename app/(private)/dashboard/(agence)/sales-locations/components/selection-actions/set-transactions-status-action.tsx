"use client"

import { RefreshCwIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"

// Action groupée « Changer le statut » de la barre flottante. Elle ne change rien elle-même : elle demande la
// fenêtre de choix (`useSetTransactionsStatusModal`), donc `preventDefault` garde la barre et la sélection ; la
// sélection se vide une fois les statuts changés.
export function SetTransactionsStatusAction({
  transactions,
  onRequest,
}: {
  transactions: Transaction[]
  onRequest: (transactions: Transaction[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(transactions)
      }}
    >
      <RefreshCwIcon />
      {TRANSACTION.button.setStatus}
    </ActionBarItem>
  )
}
