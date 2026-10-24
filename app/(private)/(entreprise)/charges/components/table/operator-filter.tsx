"use client"

import { ArrowUpDownIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { MARGIN } from "@/constants/margin"
import type { TransactionOperator } from "@/features/transaction-types/dto/schema"

// Le menu « Sens » : « Tous les sens », « Augmentations », « Réductions ». Dans l'URL, `operator`
// absent, `increase` ou `decrease`.
const ALL = "all"

const ITEMS = [
  { value: ALL, label: MARGIN.filter.operator.all },
  { value: "increase", label: MARGIN.filter.operator.increase },
  { value: "decrease", label: MARGIN.filter.operator.decrease },
] satisfies { value: TransactionOperator | typeof ALL; label: string }[]

export function OperatorFilter({
  value,
  onValueChange,
  compact = false,
}: {
  // `null` : toutes les marges.
  value: TransactionOperator | null
  onValueChange: (value: TransactionOperator | null) => void
  // Vue mobile : à côté de la recherche, 44 px de haut, sans prendre toute la largeur.
  compact?: boolean
}) {
  return (
    <MenuSelect
      label={MARGIN.filter.operator.label}
      icon={ArrowUpDownIcon}
      items={ITEMS}
      value={value ?? ALL}
      onValueChange={(next) =>
        onValueChange(next === ALL ? null : (next as TransactionOperator))
      }
      className={
        compact
          ? "w-auto data-[size=default]:h-11 data-[size=default]:rounded-xl"
          : "w-full max-sm:col-span-2 sm:w-auto"
      }
    />
  )
}
