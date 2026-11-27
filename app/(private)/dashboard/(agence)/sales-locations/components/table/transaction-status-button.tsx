"use client"

import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toFullName } from "@/lib/full-name"

import { StatusBadge } from "./transaction-cells"

// La pastille de statut d'une ligne, cliquable (droit de modifier) : elle ouvre la fenêtre de choix du statut. Le
// survol et le focus clavier la cernent d'un filet.
export function TransactionStatusButton({
  transaction,
  onRequest,
}: {
  transaction: Transaction
  onRequest: (transaction: Transaction) => void
}) {
  const name = `${transaction.property.name} — ${toFullName(transaction.client)}`

  return (
    <button
      type="button"
      aria-label={TRANSACTION.statusButton(
        name,
        TRANSACTION.status[transaction.status]
      )}
      aria-haspopup="dialog"
      title={TRANSACTION.button.setStatus}
      onClick={() => onRequest(transaction)}
      className="inline-flex cursor-pointer rounded-full ring-1 ring-transparent transition-shadow outline-none hover:ring-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <StatusBadge status={transaction.status} />
    </button>
  )
}
