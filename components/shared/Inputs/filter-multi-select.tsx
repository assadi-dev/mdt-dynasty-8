"use client"

import { FILTER_SELECT_TRIGGER } from "@/components/shared/Inputs/filter-select"
import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

// Une liste du panneau « Filtres » à **choix multiple** : son libellé au-dessus, un menu déroulant dont chaque choix
// se coche (le menu reste ouvert pour en cocher plusieurs), aucun choix coché = pas de filtre (tous). Le bouton
// affiche le choix : `allLabel` sans choix, son libellé s'il n'y en a qu'un, le premier et « +n » sinon ; une valeur
// cochée en or. `value` est la liste des valeurs cochées (`[]` : tous), dans l'ordre où elles ont été cochées ;
// `disabled` grise la liste (les choix chargent encore). Même gabarit que `FilterSelect`, qui est son pendant à choix
// unique.
export function FilterMultiSelect({
  label,
  allLabel,
  items,
  value,
  onValueChange,
  disabled,
}: {
  label: string
  // Ce que le bouton écrit quand rien n'est coché (« Tous les secteurs »).
  allLabel: string
  items: SelectFieldOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  disabled?: boolean
}) {
  const labels = new Map(items.map((item) => [item.value, item.label]))
  // Une valeur de l'URL qui n'est plus un choix (secteur supprimé) n'est pas affichée.
  const shown = value.filter((item) => labels.has(item))
  const display =
    shown.length === 0
      ? allLabel
      : shown.length === 1
        ? labels.get(shown[0])
        : `${labels.get(shown[0])} +${shown.length - 1}`

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-lux-muted">{label}</span>
      <Select
        multiple
        items={items}
        value={value}
        onValueChange={(next: string[]) => onValueChange(next)}
        disabled={disabled}
      >
        <SelectTrigger
          aria-label={label}
          className={cn(
            FILTER_SELECT_TRIGGER,
            shown.length > 0 && "text-lux-gold"
          )}
        >
          <SelectValue>
            <span className="truncate">{display}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          className="theme-lux ring-lux-cream/12"
        >
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
