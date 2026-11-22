"use client"

import type { ColumnDef, RowData } from "@tanstack/react-table"
import { EllipsisVerticalIcon, type LucideIcon } from "lucide-react"
import { Children } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

import type { DataTableFeatures } from "./data-table-features"

export const ACTIONS_COLUMN_ID = "actions"

// Une action de ligne (« Voir », « Modifier », « Supprimer »). Chaque page écrit ses actions comme
// des composants qui la rendent (`<DeleteEmployeeAction employee={…} />` → `DataTableAction`
// avec son icône, son texte et son hook) ; `DataTableRowActions` les reçoit en tableau.
// `destructive` : en rouge (suppression). Le menu se ferme au clic.
export function DataTableAction({
  icon: Icon,
  label,
  onClick,
  destructive = false,
  disabled = false,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  destructive?: boolean
  disabled?: boolean
}) {
  return (
    <DropdownMenuItem
      variant={destructive ? "destructive" : "default"}
      disabled={disabled}
      onClick={onClick}
      className="gap-2 px-2 py-1.5 text-[13px]"
    >
      <Icon aria-hidden="true" className="size-[15px]" />
      {label}
    </DropdownMenuItem>
  )
}

// La colonne d'actions d'un tableau : un seul composant, un bouton « ⋮ » qui ouvre le menu des
// `actions` reçues, dans leur ordre. Une action absente (`canDelete && <DeleteAction />` faux) est
// ignorée ; sans aucune action, rien n'est affiché. `label` nomme le bouton pour les
// technologies d'assistance (« Actions pour Weston Dominic »).
export function DataTableRowActions({
  label,
  actions,
  triggerClassName,
}: {
  label: string
  actions: React.ReactNode[]
  // Pour poser le menu hors d'un tableau (le « ⋮ » rond d'une carte) : classes ajoutées au bouton.
  triggerClassName?: string
}) {
  const items = Children.toArray(actions)
  if (items.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            className={cn(
              "size-7 rounded-md text-muted-foreground hover:bg-foreground/8 hover:text-foreground data-popup-open:bg-foreground/8 data-popup-open:text-foreground dark:hover:bg-foreground/8",
              triggerClassName
            )}
          />
        }
      >
        <EllipsisVerticalIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-auto min-w-44 ring-foreground/12"
      >
        {items}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// La colonne d'actions, à placer en dernier dans `helper.columns([...])` :
//   createActionsColumn<Employee>({
//     getLabel: toFullName,
//     getActions: (employee) => [
//       <ViewEmployeeAction employee={employee} />,
//       canDelete && <DeleteEmployeeAction employee={employee} />,
//     ],
//   })
// Ni triable ni masquable. Un clic dans le menu n'ouvre pas la ligne (`onRowClick`).
export function createActionsColumn<TData extends RowData>({
  getActions,
  getLabel,
}: {
  getActions: (row: TData) => React.ReactNode[]
  getLabel?: (row: TData) => string
}): ColumnDef<DataTableFeatures, TData> {
  return {
    id: ACTIONS_COLUMN_ID,
    enableSorting: false,
    enableHiding: false,
    header: () => <span className="sr-only">{LIST.table.actions}</span>,
    meta: {
      label: LIST.table.actions,
      headerClassName: "w-12",
      cellClassName: "w-12 text-right",
    },
    cell: ({ row }) => (
      <DataTableRowActions
        label={
          getLabel
            ? `${LIST.table.actionsFor} ${getLabel(row.original)}`
            : LIST.table.actions
        }
        actions={getActions(row.original)}
      />
    ),
  }
}
