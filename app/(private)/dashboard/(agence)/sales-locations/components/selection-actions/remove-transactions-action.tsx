"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteTransactionsModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les transactions supprimées.
export function RemoveTransactionsAction({
  transactions,
  onRequest,
}: {
  transactions: Transaction[]
  onRequest: (transactions: Transaction[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(transactions)
      }}
    >
      <Trash2Icon />
      {TRANSACTION.button.deleteMany}
    </ActionBarItem>
  )
}
