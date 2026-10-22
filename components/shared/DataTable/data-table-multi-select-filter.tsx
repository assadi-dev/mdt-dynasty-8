"use client"

import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"

import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

export type DataTableFilterOption = { value: string; label: string }

const TRIGGER =
  "h-[38px] max-w-64 max-sm:w-full max-sm:max-w-none gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3 text-[12.5px] font-semibold text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold/50 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8"

// Un filtre à choix multiple de la barre d'outils d'un tableau (« Tous les grades »). Le bouton
// affiche le choix : `allLabel` sans choix, le libellé s'il n'y en a qu'un, le premier et « +n »
// sinon. La fenêtre a sa recherche, une coche par choix (la saisie reste après un choix, pour en
// cocher plusieurs) et « Effacer ». Contrôlé : `value` est la liste des valeurs cochées, que le hook
// du tableau garde dans l'URL (`useDataTable({ filters })`). Les textes viennent de l'appelant.
export function DataTableMultiSelectFilter({
  label,
  allLabel,
  searchPlaceholder,
  emptyText,
  options,
  value,
  onValueChange,
  icon: Icon,
  disabled = false,
  className,
}: {
  // Nom du filtre pour les technologies d'assistance (« Filtrer par grade »).
  label: string
  allLabel: string
  searchPlaceholder: string
  // Affiché quand la recherche ne trouve aucun choix.
  emptyText: string
  options: DataTableFilterOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  icon?: LucideIcon
  // Pendant le chargement des choix, par exemple.
  disabled?: boolean
  className?: string
}) {
  const labels = useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options]
  )
  const items = useMemo(() => options.map((option) => option.value), [options])
  // Une valeur de l'URL qui n'est plus un choix (grade supprimé) n'est pas affichée.
  const selected = value.filter((item) => labels.has(item))

  const display =
    selected.length === 0
      ? allLabel
      : selected.length === 1
        ? labels.get(selected[0])
        : `${labels.get(selected[0])} +${selected.length - 1}`

  return (
    <Combobox
      multiple
      items={items}
      value={selected}
      onValueChange={(next: string[]) => onValueChange(next)}
      itemToStringLabel={(item: string) => labels.get(item) ?? item}
      // Cocher un choix garde la recherche saisie : on peut en cocher plusieurs d'une même recherche.
      onInputValueChange={(_, details) => {
        if (details.isItemPress) details.cancel()
      }}
      disabled={disabled}
    >
      <ComboboxTrigger
        aria-label={label}
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(TRIGGER, className)}
          />
        }
      >
        {Icon ? (
          <Icon aria-hidden="true" className="size-[15px] text-lux-muted" />
        ) : null}
        <span className="truncate">{display}</span>
        {selected.length > 0 ? (
          <span className="grid min-w-5 place-items-center rounded-full bg-lux-gold/16 px-1.5 text-[11px] leading-5 text-lux-gold tabular-nums">
            {selected.length}
          </span>
        ) : null}
      </ComboboxTrigger>
      <ComboboxContent
        align="start"
        className="theme-lux w-64 ring-lux-cream/12"
      >
        <ComboboxInput
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          showTrigger={false}
        />
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {labels.get(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
        {selected.length > 0 ? (
          <div className="border-t border-lux-cream/12 p-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onValueChange([])}
              className="w-full justify-center text-[12.5px] text-lux-muted hover:text-lux-cream"
            >
              {LIST.table.clearFilter}
            </Button>
          </div>
        ) : null}
      </ComboboxContent>
    </Combobox>
  )
}
