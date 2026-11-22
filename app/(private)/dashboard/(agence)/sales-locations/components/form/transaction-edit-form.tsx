"use client"

import { CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"
import { toFullName } from "@/lib/full-name"
import { formatPrice } from "@/lib/property-format"

import { useTransactionEditForm } from "../../hooks/use-transaction-edit-form"
import { TransactionDetailsFields } from "./transaction-details-fields"

// Formulaire de modification d'une location ou vente : en lecture seule, ce qui est figé (le bien, le client, le
// type et le total), puis les quatre champs qu'on peut changer (statut, facture, clés), les mêmes que l'étape 2
// de l'ajout. Une modification sans changement n'a rien à enregistrer : le bouton reste grisé. Pendant
// l'envoi, la fenêtre qui le porte ne se ferme pas (`useModalLock`).
export function TransactionEditForm({
  transaction,
  onSuccess,
}: {
  transaction: Transaction
  onSuccess: () => void
}) {
  const T = TRANSACTION
  const { form, onSubmit, isPending } = useTransactionEditForm({
    transaction,
    onSuccess,
  })
  useModalLock(isPending)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <div className="flex items-start justify-between gap-4 rounded-xl border border-foreground/12 bg-background px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-[13.5px] font-semibold text-foreground">
                {transaction.property.name}
              </span>
              <span className="truncate text-[12px] text-muted-foreground">
                {toFullName(transaction.client)} · {transaction.margin.name}
              </span>
            </div>
            <span className="shrink-0 text-[15px] font-bold text-gold tabular-nums">
              {formatPrice(transaction.total)}
            </span>
          </div>
        </RevealItem>

        <RevealItem className="flex flex-col gap-5">
          <TransactionDetailsFields control={form.control} />
        </RevealItem>
      </Reveal>

      <div className="flex items-center justify-between gap-3 border-t border-foreground/12 pt-4">
        <p className="hidden text-xs text-muted-foreground sm:block">
          {T.form.required}
        </p>
        <Button
          type="submit"
          disabled={isPending || !form.formState.isDirty}
          className="h-10 gap-2 rounded-md px-5 font-semibold max-sm:w-full sm:ml-auto"
        >
          {isPending ? <LoaderSpinner /> : <CheckIcon aria-hidden="true" />}
          {isPending ? T.button.saving : T.button.submitUpdate}
        </Button>
      </div>
    </form>
  )
}
