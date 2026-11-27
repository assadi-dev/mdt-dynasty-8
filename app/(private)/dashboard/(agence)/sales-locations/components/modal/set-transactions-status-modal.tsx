"use client"

import { RefreshCwIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { TRANSACTION } from "@/constants/transaction"
import type {
  Transaction,
  TransactionStatus,
} from "@/features/transactions/dto/schema"

import { useTransactionMutation } from "../../hooks/use-transaction-mutation"
import { StatusChoiceList } from "../form/status-choice-list"
import { StatusSelect } from "../form/status-select"
import { TransactionNamesList } from "./transaction-names-list"

// Le statut qu'ont toutes les transactions, `null` si elles en ont plusieurs.
function commonStatus(transactions: Transaction[]) {
  const [first, ...others] = transactions
  return others.every(({ status }) => status === first.status)
    ? first.status
    : null
}

// Contenu de la fenêtre « Changer le statut », à passer à `useModalController().open()`. Pour une transaction (clic
// sur sa pastille) comme pour plusieurs (sélection) : elle reçoit une liste, garde l'instantané pris à l'ouverture
// et rappelle le statut actuel de chacune. Le choix se fait dans une liste à choix unique pour une transaction, dans
// un menu déroulant pour plusieurs. Il part du statut commun à toutes (aucun s'il diffère) ; « Appliquer » attend
// un statut qui change quelque chose. Une transaction passe par `update` (la route de la
// modification), plusieurs par `setStatusMany` (`POST /transactions/status`). `onUpdated` vide la sélection de la
// page, sauf échec partiel : elle reste pour un nouvel essai. Le toast part de la mutation ; `mutateAsync` lève en
// cas d'échec, la fenêtre reste alors ouverte avec le choix fait.
export function SetTransactionsStatusModal({
  transactions,
  onUpdated,
}: {
  transactions: Transaction[]
  onUpdated?: () => void
}) {
  const { update, setStatusMany } = useTransactionMutation()
  const current = commonStatus(transactions)
  const [status, setStatus] = useState<TransactionStatus | null>(current)
  const single = transactions.length === 1 ? transactions[0] : null
  const StatusChoice = single ? StatusChoiceList : StatusSelect

  async function confirm() {
    if (status === null) return
    if (single) {
      await update.mutateAsync({ id: single.id, dto: { status } })
    } else {
      const { fail } = await setStatusMany.mutateAsync({
        ids: transactions.map((transaction) => transaction.id),
        status,
      })
      if (fail.length > 0) return
    }
    onUpdated?.()
  }

  return (
    <ConfirmModalContent
      icon={RefreshCwIcon}
      title={
        single
          ? TRANSACTION.statusDialog.title
          : TRANSACTION.statusDialog.manyTitle(transactions.length)
      }
      description={TRANSACTION.statusDialog.description}
      confirmLabel={TRANSACTION.button.apply}
      pendingLabel={TRANSACTION.button.applying}
      isConfirmDisabled={status === null || status === current}
      onConfirm={confirm}
    >
      <TransactionNamesList transactions={transactions} showStatus={!single} />
      <StatusChoice
        value={status}
        onChange={setStatus}
        currentValue={current}
      />
    </ConfirmModalContent>
  )
}
