"use client"

import { TagIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { TAX } from "@/constants/tax"
import { TAX_TYPES, type TaxType } from "@/features/taxes/dto/schema"

// Le menu « Type » : « Tous les types », « Fixe », « Pourcentage ». Dans l'URL, `type` absent, `fixed` ou
// `percent`.
const ALL = "all"

const ITEMS = [
  { value: ALL, label: TAX.filter.type.all },
  ...TAX_TYPES.map((type) => ({ value: type, label: TAX.type[type] })),
] satisfies { value: TaxType | typeof ALL; label: string }[]

export function TypeFilter({
  value,
  onValueChange,
  compact = false,
}: {
  // `null` : toutes les taxes.
  value: TaxType | null
  onValueChange: (value: TaxType | null) => void
  // Vue mobile : à côté de la recherche, 44 px de haut, sans prendre toute la largeur.
  compact?: boolean
}) {
  return (
    <MenuSelect
      label={TAX.filter.type.label}
      icon={TagIcon}
      items={ITEMS}
      value={value ?? ALL}
      onValueChange={(next) =>
        onValueChange(next === ALL ? null : (next as TaxType))
      }
      className={
        compact
          ? "w-auto data-[size=default]:h-11 data-[size=default]:rounded-xl"
          : "w-full max-sm:col-span-2 sm:w-auto"
      }
    />
  )
}
