"use client"

import { useId } from "react"

import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TRANSACTION } from "@/constants/transaction"
import type { TransactionStatus } from "@/features/transactions/dto/schema"
import { cn } from "@/lib/utils"

import { StatusBadge } from "../table/transaction-cells"
import { STATUS_OPTIONS } from "./status-options"

// Le choix d'un statut en menu déroulant, dans la fenêtre « Changer le statut » de la sélection multiple : les cinq
// statuts, chacun sous sa pastille. `value` vaut `null` tant qu'aucun n'est choisi (le menu affiche son invite) ;
// `currentValue` est le statut qu'ont déjà toutes les transactions visées, marqué « Actuel ».
export function StatusSelect({
  value,
  onChange,
  currentValue,
}: {
  value: TransactionStatus | null
  onChange: (value: TransactionStatus) => void
  currentValue: TransactionStatus | null
}) {
  const triggerId = useId()

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={triggerId} className={LUX_SELECT.labelClassName}>
        {TRANSACTION.statusDialog.label}
      </FieldLabel>
      <Select
        items={STATUS_OPTIONS}
        value={value}
        onValueChange={(next) => next && onChange(next as TransactionStatus)}
      >
        <SelectTrigger
          id={triggerId}
          className={cn("w-full", LUX_SELECT.triggerClassName)}
        >
          <SelectValue>
            {value ? (
              <StatusBadge status={value} />
            ) : (
              <span className="font-normal text-meta">
                {TRANSACTION.statusDialog.placeholder}
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          align="start"
          className={LUX_SELECT.contentClassName}
        >
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.content}
              {option.value === currentValue ? (
                <span className="ml-auto rounded-full border border-foreground/20 px-2 py-0.5 text-[11px] font-medium text-fg-2">
                  {TRANSACTION.statusDialog.current}
                </span>
              ) : null}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
