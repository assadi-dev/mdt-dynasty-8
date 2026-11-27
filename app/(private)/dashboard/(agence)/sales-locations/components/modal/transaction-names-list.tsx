import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toFullName } from "@/lib/full-name"

import { StatusBadge } from "../table/transaction-cells"

// Au-delà, la liste des transactions se résume en « + N autres ».
const LISTED_NAMES = 5

// Les transactions visées par une fenêtre (suppression, changement de statut) : cinq au plus, « Bien — Prénom
// Nom », puis « + N autres ». `showStatus` : la pastille du statut actuel au bout de chaque ligne.
export function TransactionNamesList({
  transactions,
  showStatus = false,
}: {
  transactions: Transaction[]
  showStatus?: boolean
}) {
  const listed = transactions.slice(0, LISTED_NAMES)
  const hidden = transactions.length - listed.length

  return (
    <ul className="flex flex-col gap-1 rounded-md border border-foreground/12 bg-card px-3.5 py-3 text-sm text-fg-2">
      {listed.map((transaction) => (
        <li
          key={transaction.id}
          className="flex items-center justify-between gap-3"
        >
          <span className="min-w-0">
            {transaction.property.name} — {toFullName(transaction.client)}
          </span>
          {showStatus ? (
            <span className="shrink-0">
              <StatusBadge status={transaction.status} />
            </span>
          ) : null}
        </li>
      ))}
      {hidden > 0 ? (
        <li className="text-meta">
          + {hidden} {TRANSACTION.dialog.others}
        </li>
      ) : null}
    </ul>
  )
}
