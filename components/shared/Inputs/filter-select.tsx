"use client"

import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

// Une liste du panneau : 38 px, fond `lux-ink`, rayon 8. Une valeur choisie s'affiche en or. Partagé avec
// `FilterMultiSelect` : les deux listes d'un même panneau ont le même gabarit.
export const FILTER_SELECT_TRIGGER =
  "w-full rounded-lg border-foreground/12 bg-background px-3 text-[13px] text-foreground data-[size=default]:h-[38px] dark:bg-background dark:hover:bg-background"

// « Tous… » : le choix qui retire le filtre. Un filtre n'a pas de valeur `null` dans une liste : son choix
// « tous » porte cette valeur-ci.
const ALL = "all"

// Une liste du panneau : son libellé au-dessus, « tous… » en premier choix. `value` `null` : pas de filtre.
export function FilterSelect({
  label,
  allLabel,
  items,
  value,
  onValueChange,
  disabled,
}: {
  label: string
  allLabel: string
  items: SelectFieldOption[]
  value: string | null
  onValueChange: (value: string | null) => void
  disabled?: boolean
}) {
  const choices = [{ value: ALL, label: allLabel }, ...items]

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select
        items={choices}
        value={value ?? ALL}
        onValueChange={(next) =>
          onValueChange(next === null || next === ALL ? null : next)
        }
        disabled={disabled}
      >
        <SelectTrigger
          aria-label={label}
          className={cn(
            FILTER_SELECT_TRIGGER,
            value !== null && "text-gold"
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          className="ring-foreground/12"
        >
          {choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
