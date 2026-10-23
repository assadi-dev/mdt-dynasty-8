"use client"

import type { ReactTable, RowData } from "@tanstack/react-table"
import { CheckIcon, Columns3Icon, LockIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

import type { DataTableFeatures } from "./data-table-features"

const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// Les couleurs du libellé, de la case et du cadenas sont imposées (`!`) : le composant de base recolore tous les
// descendants d'une ligne surlignée (`focus:**:text-accent-foreground`), ce qui ferait virer le libellé à l'or
// et grisonner la coche, là où la maquette garde le crème et l'encre.
// Une ligne du menu (maquette `bgkIq`) : 32 px, rayon 8, la case à gauche, le libellé en 13 px. Le pointeur ou
// le clavier la surlignent d'un voile crème. La case intégrée du composant (à droite) est masquée : c'est la
// nôtre, à gauche.
const ITEM =
  "group/column h-8 gap-2.5 rounded-lg px-2.5 py-0 text-[13px] font-medium text-lux-cream focus:bg-lux-cream/4 focus:text-lux-cream data-disabled:opacity-100 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"

// Un pied de menu : un texte, pas un bouton plein.
const FOOTER_ACTION = "h-auto rounded-sm p-0 text-[12.5px] focus:bg-transparent"

// « Colonnes » (maquette `RVr89`) : un menu de 248 px. En-tête « COLONNES AFFICHÉES » et le compteur « 8 / 8 »
// (affichées sur total), une ligne par colonne, puis « Réinitialiser » (les colonnes du premier affichage) et
// « Tout afficher ». Une colonne masquable a sa case or ; une colonne **verrouillée** (`meta.locked`) est cochée,
// grisée et marquée d'un cadenas : elle ne se masque pas. La case de sélection et la colonne d'actions n'y
// figurent pas. Le menu reste ouvert pendant qu'on coche.
export function DataTableColumnsMenu<TData extends RowData>({
  table,
  onReset,
}: {
  table: ReactTable<DataTableFeatures, TData>
  onReset: () => void
}) {
  const columns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide() || column.columnDef.meta?.locked)
  if (!columns.some((column) => column.getCanHide())) return null
  const shown = columns.filter((column) => column.getIsVisible()).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label={LIST.table.columnsLabel}
            className={TRIGGER}
          />
        }
      >
        <Columns3Icon className="size-[15px]" />
        {LIST.table.columns}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="theme-lux w-[248px] rounded-xl p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <DropdownMenuGroup>
          <div className="flex items-center justify-between px-2.5 pt-2 pb-1.5">
            <DropdownMenuLabel className="p-0 text-[10.5px] font-semibold tracking-[0.5px] text-lux-muted uppercase">
              {LIST.table.columnsTitle}
            </DropdownMenuLabel>
            <span className="text-[11px] font-medium text-lux-muted tabular-nums">
              {shown} / {columns.length}
            </span>
          </div>
          {columns.map((column) => {
            const locked = !column.getCanHide()
            return (
              <DropdownMenuCheckboxItem
                key={column.id}
                checked={column.getIsVisible()}
                onCheckedChange={(checked) => column.toggleVisibility(checked)}
                disabled={locked}
                className={ITEM}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px] border-lux-cream/30 text-lux-ink! **:text-lux-ink! group-data-checked/column:border-lux-gold group-data-checked/column:bg-lux-gold",
                    locked &&
                      "group-data-checked/column:border-lux-text-disabled group-data-checked/column:bg-lux-text-disabled"
                  )}
                >
                  <CheckIcon
                    strokeWidth={3}
                    className="size-[11px] opacity-0 group-data-checked/column:opacity-100"
                  />
                </span>
                <span className="flex-1 text-lux-cream!">
                  {column.columnDef.meta?.label ?? column.id}
                </span>
                {locked ? (
                  <>
                    <LockIcon
                      aria-hidden="true"
                      className="size-3 text-lux-text-disabled!"
                    />
                    <span className="sr-only">{LIST.table.columnLocked}</span>
                  </>
                ) : null}
              </DropdownMenuCheckboxItem>
            )
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="-mx-0 my-1 bg-lux-cream/12" />
        <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
          <DropdownMenuItem
            closeOnClick={false}
            onClick={onReset}
            className={cn(FOOTER_ACTION, "font-medium text-lux-muted")}
          >
            {LIST.table.columnsReset}
          </DropdownMenuItem>
          <DropdownMenuItem
            closeOnClick={false}
            onClick={() => table.toggleAllColumnsVisible(true)}
            className={cn(
              FOOTER_ACTION,
              "font-semibold text-lux-gold focus:text-lux-gold-soft"
            )}
          >
            {LIST.table.columnsShowAll}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
