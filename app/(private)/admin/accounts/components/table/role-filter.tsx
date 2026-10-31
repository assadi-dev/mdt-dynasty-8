"use client"

import { ShieldIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { ACCOUNT } from "@/constants/account"

import { useFetchEmployeeGrades } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-fetch-employee-grades"

// Le filtre « Rôle » de la barre d'outils : plusieurs rôles à la fois, du plus haut rang au plus bas.
// Les choix viennent des grades de la page Employés (`GET /employees/grades`, ouverte à
// `account:read`) : même requête, même cache. Désactivé tant qu'ils chargent (ou si leur chargement
// échoue).
export function RoleFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const { data: roles } = useFetchEmployeeGrades()
  const options = useMemo(
    () => (roles ?? []).map((role) => ({ value: role.id, label: role.name })),
    [roles]
  )

  return (
    <DataTableMultiSelectFilter
      label={ACCOUNT.filter.role.label}
      allLabel={ACCOUNT.filter.role.all}
      searchPlaceholder={ACCOUNT.filter.role.search}
      emptyText={ACCOUNT.filter.role.empty}
      icon={ShieldIcon}
      options={options}
      value={value}
      onValueChange={onValueChange}
      disabled={!roles}
    />
  )
}
