"use client"

import { ListFilterIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { ACCOUNT } from "@/constants/account"
import type { AccountStatus } from "@/features/accounts/dto/schema"

// Le menu « Statut » : « Tous », « Actifs », « Suspendus ». Dans l'URL, `status` absent, `active` ou
// `suspended`.
const ALL = "all"

const ITEMS = [
  { value: ALL, label: ACCOUNT.filter.status.all },
  { value: "active", label: ACCOUNT.filter.status.active },
  { value: "suspended", label: ACCOUNT.filter.status.suspended },
] satisfies { value: AccountStatus | typeof ALL; label: string }[]

export function StatusFilter({
  value,
  onValueChange,
}: {
  // `null` : tous les comptes.
  value: AccountStatus | null
  onValueChange: (value: AccountStatus | null) => void
}) {
  return (
    <MenuSelect
      label={ACCOUNT.filter.status.label}
      icon={ListFilterIcon}
      items={ITEMS}
      value={value ?? ALL}
      onValueChange={(next) =>
        onValueChange(next === ALL ? null : (next as AccountStatus))
      }
      className="w-full max-sm:col-span-2 sm:w-auto"
    />
  )
}
