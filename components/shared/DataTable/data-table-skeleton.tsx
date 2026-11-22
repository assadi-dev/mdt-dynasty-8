import type { Column, RowData } from "@tanstack/react-table"

import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import type { DataTableFeatures } from "./data-table-features"

export const SKELETON_ROWS = 5

// Largeurs des barres, d'une ligne à l'autre : un squelette moins mécanique.
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-2/5", "w-3/5"]

// Les lignes du premier chargement : une barre par colonne affichée, sur `SKELETON_ROWS` lignes de
// la hauteur des vraies. La case de sélection devient un petit carré.
export function DataTableSkeletonRows<TData extends RowData>({
  columns,
  selectColumnId,
}: {
  columns: Column<DataTableFeatures, TData>[]
  selectColumnId: string
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
    <TableRow
      key={rowIndex}
      data-testid="data-table-skeleton-row"
      className="h-[54px] border-foreground/8 hover:bg-transparent"
    >
      {columns.map((column, columnIndex) => (
        <TableCell
          key={column.id}
          className={cn("px-3", column.columnDef.meta?.cellClassName)}
        >
          <Skeleton
            className={cn(
              "h-3.5 rounded bg-foreground/8",
              column.id === selectColumnId
                ? "size-4"
                : WIDTHS[(rowIndex + columnIndex) % WIDTHS.length]
            )}
          />
        </TableCell>
      ))}
    </TableRow>
  ))
}
