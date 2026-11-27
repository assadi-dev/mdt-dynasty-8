"use client"

import { KeyRoundIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useTransactionForm } from "../../hooks/use-transaction-form"
import {
  TRANSACTION_STEP_COUNT,
  TRANSACTION_STEPS,
} from "../../types/transaction-step"
import { TransactionForm } from "../form/transaction-form"

// Contenu de la fenêtre d'ajout (maquette `DKaWZ`) et de modification d'une location ou vente, à passer à
// `useModalController().open()` avec `TRANSACTION_MODAL_OPTIONS`. Médaillon or (clé), titre « Nouvelle location /
// vente » ou « Modifier la location / vente » et, dessous, l'étape en cours : « Étape 1 sur 3 — Client, bien et
// taxes ». `transaction` est celle de la ligne à l'ouverture : la fenêtre garde cet instantané. Elle démonte son
// contenu fermée : le formulaire repart de zéro à chaque ouverture, et se ferme à la réussite, jamais sur un
// échec : la saisie reste.
export function TransactionFormModal({
  transaction,
}: {
  transaction?: Transaction
}) {
  const { close } = useModalController()
  const state = useTransactionForm({ transaction, onSuccess: close })
  const { current } = state.steps

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={KeyRoundIcon}
            title={
              transaction
                ? TRANSACTION.form.editTitle
                : TRANSACTION.form.createTitle
            }
            description={TRANSACTION.form.stepOf(
              current + 1,
              TRANSACTION_STEP_COUNT,
              TRANSACTION.form.steps[TRANSACTION_STEPS[current].id]
            )}
          />
        }
      >
        <TransactionForm state={state} />
      </CustomFormModalContent>
    </>
  )
}
