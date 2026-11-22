"use client"

import { FlexRender, type Header, type RowData } from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react"

import { TableHead } from "@/components/ui/table"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

import type { DataTableFeatures } from "./data-table-features"

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const

// Un en-tête de colonne. Triable (`column.getCanSort()`), son libellé devient un bouton qui
// alterne croissant, décroissant, puis le tri par défaut ; la flèche dit le sens appliqué par
// l'API. `aria-sort` l'annonce aux technologies d'assistance.
export function DataTableColumnHeader<TData extends RowData>({
  header,
}: {
  header: Header<DataTableFeatures, TData>
}) {
  // Le compilateur React mémoïserait ce composant sur sa seule prop `header`, dont la référence ne change pas
  // quand le tri change : `column.getIsSorted()` lit un état mutable de la table, la flèche et `aria-sort`
  // resteraient sur l'ancien tri dans le navigateur (les tests, sans compilateur, ne le voient pas).
  "use no memo"
  const { column } = header
  const meta = column.columnDef.meta
  const sorted = column.getIsSorted()
  const SortIcon =
    sorted === "asc"
      ? ArrowUpIcon
      : sorted === "desc"
        ? ArrowDownIcon
        : ChevronsUpDownIcon

  return (
    <TableHead
      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
      className={cn(
        "h-[37px] px-3 text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase",
        meta?.headerClassName
      )}
    >
      {header.isPlaceholder ? null : column.getCanSort() ? (
        <button
          type="button"
          onClick={column.getToggleSortingHandler()}
          aria-label={`${LIST.table.sortBy} ${meta?.label ?? column.id}${
            sorted === "asc"
              ? `, ${LIST.table.sortAsc}`
              : sorted === "desc"
                ? `, ${LIST.table.sortDesc}`
                : ""
          }`}
          className={cn(
            "-mx-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 uppercase outline-none hover:text-foreground focus-visible:shadow-lux-focus",
            sorted && "text-gold"
          )}
        >
          <FlexRender header={header} />
          <SortIcon
            aria-hidden="true"
            className={cn("size-3.5", !sorted && "opacity-50")}
          />
        </button>
      ) : (
        <FlexRender header={header} />
      )}
    </TableHead>
  )
}
