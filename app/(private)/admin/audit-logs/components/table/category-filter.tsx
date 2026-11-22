"use client"

import { ListFilterIcon } from "lucide-react"
import { useMemo } from "react"

import { AUDIT_CATEGORY_META } from "@/components/shared/AuditLog/audit-log-meta"
import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { AUDIT_LOG } from "@/constants/audit-log"
import { AuditCategorySchema } from "@/features/audit/dto/schema"

// Le filtre « Catégorie » de la barre d'outils : plusieurs familles à la fois (ventes, locations, biens, clients, compte, équipe, agence),
// dans l'ordre du catalogue.
export function CategoryFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const options = useMemo(
    () =>
      AuditCategorySchema.options.map((category) => ({
        value: category,
        label: AUDIT_CATEGORY_META[category]?.label ?? category,
      })),
    []
  )

  return (
    <DataTableMultiSelectFilter
      label={AUDIT_LOG.filter.category.label}
      allLabel={AUDIT_LOG.filter.category.all}
      searchPlaceholder={AUDIT_LOG.filter.category.search}
      emptyText={AUDIT_LOG.filter.category.empty}
      icon={ListFilterIcon}
      options={options}
      value={value}
      onValueChange={onValueChange}
    />
  )
}
