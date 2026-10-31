"use client"

import { ShieldIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { EMPLOYEE } from "@/constants/employee"

import { useFetchEmployeeGrades } from "../../hooks/use-fetch-employee-grades"

// Le filtre « Grade » de la barre d'outils : plusieurs grades à la fois, du plus haut rang au plus
// bas. Désactivé tant que les grades chargent (ou si leur chargement échoue).
export function GradeFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const { data: grades } = useFetchEmployeeGrades()
  const options = useMemo(
    () =>
      (grades ?? []).map((grade) => ({ value: grade.id, label: grade.name })),
    [grades]
  )

  return (
    <DataTableMultiSelectFilter
      label={EMPLOYEE.filter.grade.label}
      allLabel={EMPLOYEE.filter.grade.all}
      searchPlaceholder={EMPLOYEE.filter.grade.search}
      emptyText={EMPLOYEE.filter.grade.empty}
      icon={ShieldIcon}
      options={options}
      value={value}
      onValueChange={onValueChange}
      disabled={!grades}
    />
  )
}
