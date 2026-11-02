"use client"

import { KeyRoundIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { TransactionEditForm } from "../form/transaction-edit-form"

// Contenu de la fenêtre de modification d'une location ou vente, à passer à `useModalController().open()`. La
// transaction est celle de la ligne à l'ouverture : la fenêtre garde cet instantané. Elle se ferme à la
// réussite, jamais sur un échec : la saisie reste.
export function EditTransactionModal({
  transaction,
}: {
  transaction: Transaction
}) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={KeyRoundIcon}
            title={TRANSACTION.form.editTitle}
            description={TRANSACTION.form.editDescription}
          />
        }
      >
        <TransactionEditForm transaction={transaction} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
