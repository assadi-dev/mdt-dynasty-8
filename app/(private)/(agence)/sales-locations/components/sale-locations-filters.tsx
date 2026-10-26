"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { FilterSelect } from "@/components/shared/Inputs/filter-select"
import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { SALE_LOCATION } from "@/constants/sale-location"
import {
  SALE_LOCATION_STATUSES,
  type SaleLocationStatus,
} from "@/features/sale-locations/dto/schema"
import { cn } from "@/lib/utils"

import type { SaleLocationFilters } from "../types/sale-location"

// Le bouton « Filtres » de la barre d'outils : même gabarit que « Colonnes » ; ouvert, fond et contour or.
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// Des filtres s'appliquent (panneau fermé) : le bouton prend le fond or léger et le texte or (`hpXHz`) ;
// ouvert, il garde le texte crème.
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

const NO_FILTERS: SaleLocationFilters = {
  categoryId: null,
  transactionTypeId: null,
  status: null,
}

const STATUS_ITEMS = SALE_LOCATION_STATUSES.map((status) => ({
  value: status,
  label: SALE_LOCATION.status[status],
}))

// Combien de filtres s'appliquent : un par liste qui n'est pas sur « tous… ». La recherche ne compte pas (son
// champ est déjà sous les yeux).
const countActive = (filters: SaleLocationFilters) =>
  Object.values(filters).filter((value) => value !== null).length

// Le contenu du panneau : les trois listes éditent un brouillon, que « Appliquer » envoie et que
// « Réinitialiser » vide (sans l'envoyer). Il naît à l'ouverture du panneau : le brouillon repart toujours
// des filtres de l'URL.
function SaleLocationsFiltersForm({
  initial,
  categoryOptions,
  typeOptions,
  optionsDisabled,
  onApply,
  onClose,
}: {
  initial: SaleLocationFilters
  categoryOptions: SelectFieldOption[]
  typeOptions: SelectFieldOption[]
  optionsDisabled: boolean
  onApply: (filters: SaleLocationFilters) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const set = <K extends keyof SaleLocationFilters>(
    key: K,
    value: SaleLocationFilters[K]
  ) => setDraft((previous) => ({ ...previous, [key]: value }))

  return (
    <>
      {/* La croix et « Réinitialiser » dessinent la maquette, mais leur zone cliquable dépasse le dessin
          (marges négatives) : au moins 24 × 24 px, la cible minimale de WCAG 2.2 AA. */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <PopoverTitle className="text-sm font-semibold text-lux-cream">
          {SALE_LOCATION.filter.title}
        </PopoverTitle>
        <button
          type="button"
          aria-label={SALE_LOCATION.filter.close}
          onClick={onClose}
          className="-my-1.5 -mr-2 grid size-8 place-items-center rounded-md text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <XIcon aria-hidden="true" className="size-[15px]" />
        </button>
      </div>

      <div className="flex flex-col gap-3.5 border-y border-lux-cream/12 p-4">
        <FilterSelect
          label={SALE_LOCATION.filter.category.label}
          allLabel={SALE_LOCATION.filter.category.all}
          items={categoryOptions}
          value={draft.categoryId}
          onValueChange={(next) => set("categoryId", next)}
          disabled={optionsDisabled}
        />
        <FilterSelect
          label={SALE_LOCATION.filter.type.label}
          allLabel={SALE_LOCATION.filter.type.all}
          items={typeOptions}
          value={draft.transactionTypeId}
          onValueChange={(next) => set("transactionTypeId", next)}
          disabled={optionsDisabled}
        />
        <FilterSelect
          label={SALE_LOCATION.filter.status.label}
          allLabel={SALE_LOCATION.filter.status.all}
          items={STATUS_ITEMS}
          value={draft.status}
          onValueChange={(next) =>
            set("status", next as SaleLocationStatus | null)
          }
        />
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          className="-mx-2 -my-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          {SALE_LOCATION.filter.reset}
        </button>
        <Button
          type="button"
          onClick={() => onApply(draft)}
          className="h-auto rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
        >
          {SALE_LOCATION.filter.apply}
        </Button>
      </div>
    </>
  )
}

// Le bouton « Filtres » et son panneau (maquette `L5HWkI`, 320 px, calqué sur celui des biens) : catégorie du
// bien, type de transaction et statut. Les choix de « Catégorie » et de « Type » viennent de l'API
// (`useSaleLocationOptions`), jamais d'une liste écrite ici. « Appliquer » envoie les filtres (retour en page 1)
// et ferme le panneau.
export function SaleLocationsFilters({
  value,
  categoryOptions,
  typeOptions,
  optionsPending,
  onApply,
}: {
  // Les filtres en cours, ceux de l'URL.
  value: SaleLocationFilters
  categoryOptions: SelectFieldOption[]
  typeOptions: SelectFieldOption[]
  // Les listes de catégories et de types chargent encore.
  optionsPending: boolean
  onApply: (filters: SaleLocationFilters) => void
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
            className={cn(TRIGGER, activeCount > 0 && TRIGGER_ACTIVE)}
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden="true" className="size-[15px]" />
        {SALE_LOCATION.filter.button}
        {activeCount > 0 ? (
          <>
            {/* La pastille (18 px, maquette `r6Cie3`) est visuelle ; le nombre est annoncé à part. */}
            <span
              aria-hidden="true"
              className="grid size-[18px] place-items-center rounded-full bg-lux-gold text-[11px] font-bold text-lux-ink"
            >
              {activeCount}
            </span>
            <span className="sr-only">
              {SALE_LOCATION.filter.active(activeCount)}
            </span>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-80 gap-0 rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <SaleLocationsFiltersForm
          initial={value}
          categoryOptions={categoryOptions}
          typeOptions={typeOptions}
          optionsDisabled={optionsPending}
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
