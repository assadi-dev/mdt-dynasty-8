"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { FilterSelect } from "@/components/shared/Inputs/filter-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { MARGIN } from "@/constants/margin"
import {
  TRANSACTION_OPERATORS,
  TRANSACTION_TYPE_NO_ZONE,
  type TransactionOperator,
} from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import { useZoneOptions } from "../../hooks/use-zone-options"

// Les filtres de la liste des marges, tels que l'URL les porte : `null` = pas de filtre.
export type MarginFilters = {
  operator: TransactionOperator | null
  // Les secteurs cochés : des identifiants, ou `TRANSACTION_TYPE_NO_ZONE` (« Sans secteur ») ; vide : tous.
  zoneIds: string[]
}

const NO_FILTERS: MarginFilters = { operator: null, zoneIds: [] }

// La case d'une liste du panneau : or une fois cochée, comme celles du tableau.
const CHECKBOX =
  "border-lux-cream/30 data-checked:border-lux-gold data-checked:bg-lux-gold data-checked:text-lux-ink dark:bg-transparent dark:data-checked:bg-lux-gold"

const OPERATOR_ITEMS = TRANSACTION_OPERATORS.map((operator) => ({
  value: operator,
  label:
    MARGIN.filter.operator[operator === "increase" ? "increase" : "decrease"],
}))

// Le bouton « Filtres » : même gabarit que « Colonnes » ; ouvert, fond et contour or. `compact` (vue mobile) : 44 px.
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"
const TRIGGER_COMPACT = "h-11 max-sm:w-auto rounded-xl"

// Des filtres s'appliquent (panneau fermé) : le bouton prend le fond or léger et le texte or ; ouvert, il garde le
// texte crème.
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

// Combien de filtres s'appliquent : un par liste qui n'est pas sur « tous… » (trois secteurs cochés comptent pour un
// seul filtre). La recherche ne compte pas (son champ est déjà sous les yeux).
const countActive = (filters: MarginFilters) =>
  (filters.operator !== null ? 1 : 0) + (filters.zoneIds.length > 0 ? 1 : 0)

// La liste des secteurs, à choix multiple : une case par secteur (« Sans secteur » en premier), aucune cochée = tous les
// secteurs. Quelques secteurs seulement : la liste reste dans le panneau (défilante au-delà de six), sans second menu
// flottant par-dessus.
function ZoneCheckboxes({
  items,
  value,
  onValueChange,
  disabled,
}: {
  items: { value: string; label: string }[]
  value: string[]
  onValueChange: (value: string[]) => void
  disabled: boolean
}) {
  const toggle = (item: string, checked: boolean) =>
    onValueChange(
      checked ? [...value, item] : value.filter((selected) => selected !== item)
    )

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-medium text-lux-muted">
        {MARGIN.filter.zone.label}
      </legend>
      <div className="flex max-h-[11.5rem] flex-col gap-0.5 overflow-y-auto rounded-lg border border-lux-cream/12 bg-lux-ink p-1">
        {items.map((item) => (
          <label
            key={item.value}
            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-lux-cream hover:bg-lux-cream/8 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50"
          >
            <Checkbox
              aria-label={item.label}
              // Le `fieldset` grisé ne suffit pas : la case de Base UI n'est pas un contrôle natif.
              disabled={disabled}
              checked={value.includes(item.value)}
              onCheckedChange={(checked) => toggle(item.value, checked)}
              className={CHECKBOX}
            />
            <span className="truncate">{item.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// Le contenu du panneau : les listes éditent un brouillon, que « Appliquer » envoie et que « Réinitialiser » vide (sans
// l'envoyer). Il naît à l'ouverture du panneau : le brouillon repart toujours des filtres de l'URL. La liste des
// secteurs demande `zone:read` : sans ce droit, ou si elle ne charge pas, elle n'est pas proposée.
function MarginsFiltersForm({
  initial,
  onApply,
  onClose,
}: {
  initial: MarginFilters
  onApply: (filters: MarginFilters) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const zones = useZoneOptions()
  const showZone = !zones.isForbidden && !zones.isError
  const zoneItems = useMemo(
    () => [
      { value: TRANSACTION_TYPE_NO_ZONE, label: MARGIN.filter.zone.none },
      ...zones.options,
    ],
    [zones.options]
  )

  return (
    <>
      {/* La croix et « Réinitialiser » dessinent la maquette, mais leur zone cliquable dépasse le dessin (marges
          négatives) : au moins 24 × 24 px, la cible minimale de WCAG 2.2 AA. */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <PopoverTitle className="text-sm font-semibold text-lux-cream">
          {MARGIN.filter.title}
        </PopoverTitle>
        <button
          type="button"
          aria-label={MARGIN.filter.close}
          onClick={onClose}
          className="-my-1.5 -mr-2 grid size-8 place-items-center rounded-md text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <XIcon aria-hidden="true" className="size-[15px]" />
        </button>
      </div>

      <div className="flex flex-col gap-3.5 border-y border-lux-cream/12 p-4">
        {showZone ? (
          <ZoneCheckboxes
            items={zoneItems}
            value={draft.zoneIds}
            onValueChange={(next) =>
              setDraft((previous) => ({ ...previous, zoneIds: next }))
            }
            disabled={zones.isPending}
          />
        ) : null}
        <FilterSelect
          label={MARGIN.filter.operator.label}
          allLabel={MARGIN.filter.operator.all}
          items={OPERATOR_ITEMS}
          value={draft.operator}
          onValueChange={(next) =>
            setDraft((previous) => ({
              ...previous,
              operator: next as TransactionOperator | null,
            }))
          }
        />
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          className="-mx-2 -my-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          {MARGIN.filter.clear}
        </button>
        <Button
          type="button"
          onClick={() => onApply(draft)}
          className="h-auto rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
        >
          {MARGIN.filter.apply}
        </Button>
      </div>
    </>
  )
}

// Le bouton « Filtres » et son panneau (320 px, calqué sur celui des locations et ventes) : le secteur et le sens de la
// marge, réunis. « Appliquer » envoie les deux (retour en page 1) et ferme le panneau ; la pastille du bouton dit
// combien de filtres s'appliquent.
export function MarginsFilters({
  value,
  onApply,
  compact = false,
}: {
  // Les filtres en cours, ceux de l'URL.
  value: MarginFilters
  onApply: (filters: MarginFilters) => void
  // Vue mobile : à côté de la recherche, 44 px de haut, sans prendre toute la largeur.
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const activeCount = countActive(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              TRIGGER,
              compact && TRIGGER_COMPACT,
              activeCount > 0 && TRIGGER_ACTIVE
            )}
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden="true" className="size-[15px]" />
        {MARGIN.filter.button}
        {activeCount > 0 ? (
          <>
            {/* La pastille (18 px) est visuelle ; le nombre est annoncé à part. */}
            <span
              aria-hidden="true"
              className="grid size-[18px] place-items-center rounded-full bg-lux-gold text-[11px] font-bold text-lux-ink"
            >
              {activeCount}
            </span>
            <span className="sr-only">{MARGIN.filter.active(activeCount)}</span>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-80 gap-0 rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <MarginsFiltersForm
          initial={value}
          onApply={(filters) => {
            onApply(filters)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
