"use client"

import { KeyRoundIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { TRANSACTION } from "@/constants/transaction"
import { useModalController } from "@/hooks/use-modal-controller"

import { useTransactionForm } from "../../hooks/use-transaction-form"
import {
  TRANSACTION_STEP_COUNT,
  TRANSACTION_STEPS,
} from "../../types/transaction-step"
import { TransactionForm } from "../form/transaction-form"

// Contenu de la fenêtre d'ajout d'une location ou vente (maquette `DKaWZ`), à passer à
// `useModalController().open()`. Médaillon or (clé), titre « Nouvelle location / vente » et, dessous, l'étape en
// cours : « Étape 1 sur 3 — Client, bien et taxes ». Elle démonte son contenu fermée : le formulaire repart à
// vide à chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function TransactionFormModal() {
  const { close } = useModalController()
  const state = useTransactionForm({ onSuccess: close })
  const { current } = state.steps

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={KeyRoundIcon}
            title={TRANSACTION.form.createTitle}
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
