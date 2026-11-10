"use client"

import { MapPinIcon } from "lucide-react"

import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { EMPLOYEE } from "@/constants/employee"

import { useEmployeeZoneOptions } from "../../hooks/use-employee-zone-options"

// Le filtre « Zone » de la barre d'outils : plusieurs zones à la fois, par ordre alphabétique ; l'employé
// affiché est affecté à l'une d'elles. Désactivé tant que les zones chargent (ou si leur chargement échoue).
// Les zones demandent `zone:read` : sans ce droit, le filtre n'est pas proposé (même règle que le champ
// « Affectation » des formulaires).
export function ZoneFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const { options, isPending, isError, isForbidden } = useEmployeeZoneOptions()
  if (isForbidden) return null

  return (
    <DataTableMultiSelectFilter
      label={EMPLOYEE.filter.zone.label}
      allLabel={EMPLOYEE.filter.zone.all}
      searchPlaceholder={EMPLOYEE.filter.zone.search}
      emptyText={EMPLOYEE.filter.zone.empty}
      icon={MapPinIcon}
      options={options}
      value={value}
      onValueChange={onValueChange}
      disabled={isPending || isError}
    />
  )
}
