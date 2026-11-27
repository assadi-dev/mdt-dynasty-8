"use client"

import { useId } from "react"

import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { TRANSACTION } from "@/constants/transaction"
import {
  TRANSACTION_STATUSES,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"

import { StatusBadge } from "../table/transaction-cells"

// Le choix d'un statut dans la fenêtre « Changer le statut » d'une transaction (clic sur sa pastille) : les cinq
// statuts à la suite, chacun sous sa pastille, un seul coché. `value` vaut `null` tant qu'aucun ne l'est ; `currentValue` est le statut qu'ont déjà
// toutes les transactions visées, marqué « Actuel ».
export function StatusChoiceList({
  value,
  onChange,
  currentValue,
}: {
  value: TransactionStatus | null
  onChange: (value: TransactionStatus) => void
  currentValue: TransactionStatus | null
}) {
  const labelId = useId()

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel id={labelId}>{TRANSACTION.statusDialog.label}</FieldLabel>
      <RadioGroup
        value={value ?? ""}
        onValueChange={(next) => onChange(next as TransactionStatus)}
        aria-labelledby={labelId}
        className="gap-1.5"
      >
        {TRANSACTION_STATUSES.map((status) => (
          <label
            key={status}
            className="flex h-11 cursor-pointer items-center gap-3 rounded-lg border border-foreground/12 px-3.5 transition-colors hover:bg-foreground/8 has-[[data-checked]]:border-tint has-[[data-checked]]:bg-tint/16"
          >
            <RadioGroupItem value={status} />
            <StatusBadge status={status} />
            {status === currentValue ? (
              <span className="ml-auto rounded-full border border-foreground/20 px-2 py-0.5 text-[11px] font-medium text-fg-2">
                {TRANSACTION.statusDialog.current}
              </span>
            ) : null}
          </label>
        ))}
      </RadioGroup>
    </div>
  )
}
