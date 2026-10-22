"use client"

import { ListFilterIcon } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { EMPLOYEE } from "@/constants/employee"
import type { EmployeeStatus } from "@/features/employees/dto/schema"

// Le menu « Statut » : « Tous », « Actifs », « Suspendus ». Dans l'URL, `status` absent, `active` ou
// `suspended`.
const ALL = "all"

const ITEMS = [
  { value: ALL, label: EMPLOYEE.filter.status.all },
  { value: "active", label: EMPLOYEE.filter.status.active },
  { value: "suspended", label: EMPLOYEE.filter.status.suspended },
] satisfies { value: EmployeeStatus | typeof ALL; label: string }[]

export function StatusFilter({
  value,
  onValueChange,
}: {
  // `null` : tous les employés.
  value: EmployeeStatus | null
  onValueChange: (value: EmployeeStatus | null) => void
}) {
  return (
    <MenuSelect
      label={EMPLOYEE.filter.status.label}
      icon={ListFilterIcon}
      items={ITEMS}
      value={value ?? ALL}
      onValueChange={(next) =>
        onValueChange(next === ALL ? null : (next as EmployeeStatus))
      }
      className="w-full max-sm:col-span-2 sm:w-auto"
    />
  )
}
