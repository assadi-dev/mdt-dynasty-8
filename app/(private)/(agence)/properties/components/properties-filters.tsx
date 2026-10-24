"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useState } from "react"

import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_COMMERCIAL_MODES,
  type PropertyCommercialMode,
} from "@/features/properties/dto/schema"
import { cn } from "@/lib/utils"

import type { PropertyFilters } from "../types/property"

// Le bouton « Filtres » de la barre d'outils : même gabarit que « Colonnes » ; ouvert, fond et contour or
// (maquette `R5PJu`).
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// Des filtres s'appliquent (panneau fermé) : le bouton prend le fond or léger et le texte or, comme le bouton
// « Filtres » de la maquette Locations - Ventes (`hpXHz`) ; ouvert, il garde le texte crème de `R5PJu`.
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

// Une liste du panneau : 38 px, fond `lux-ink`, rayon 8. Une valeur choisie s'affiche en or.
const SELECT_TRIGGER =
  "w-full rounded-lg border-lux-cream/12 bg-lux-ink px-3 text-[13px] text-lux-cream data-[size=default]:h-[38px] dark:bg-lux-ink dark:hover:bg-lux-ink"

// « Tous… » : le choix qui retire le filtre. Un filtre n'a pas de valeur `null` dans une liste : son choix
// « tous » porte cette valeur-ci.
const ALL = "all"

// Combien de filtres s'appliquent : un par liste qui n'est pas sur « tous… ». La recherche ne compte pas (son
// champ est déjà sous les yeux).
const countActive = (
  filters: PropertyFilters,
  hide: readonly HideableFilter[]
) =>
  Object.entries(filters).filter(
    ([key, value]) => value !== null && !hide.includes(key as HideableFilter)
  ).length

// Les listes qu'une page peut retirer du panneau : la page « Biens disponibles » n'a ni « Disponibilité » (tous les
// biens le sont) ni « En ligne » (l'état n'y est pas montré).
export type HideableFilter = "isAvailable" | "isOnline"

const NO_HIDDEN_FILTERS: readonly HideableFilter[] = []

const NO_FILTERS: PropertyFilters = {
  typeId: null,
  categoryId: null,
  commercialMode: null,
  isAvailable: null,
  isOnline: null,
}

const MODE_ITEMS = PROPERTY_COMMERCIAL_MODES.map((mode) => ({
  value: mode,
  label: PROPERTY.form.commercialModes[mode].label,
}))

const AVAILABILITY_ITEMS = [
  { value: "true", label: PROPERTY.filter.availability.available },
  { value: "false", label: PROPERTY.filter.availability.unavailable },
]

const ONLINE_ITEMS = [
  { value: "true", label: PROPERTY.filter.online.online },
  { value: "false", label: PROPERTY.filter.online.offline },
]

// Un filtre booléen se choisit dans une liste de textes : « true » / « false » dans la liste, `true` /
// `false` dans les filtres.
const toChoice = (value: boolean | null) =>
  value === null ? null : String(value)
const fromChoice = (value: string | null) =>
  value === null ? null : value === "true"

// Une liste du panneau : son libellé au-dessus, « tous… » en premier choix. `value` `null` : pas de filtre.
function FilterSelect({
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
      <span className="text-xs font-medium text-lux-muted">{label}</span>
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
          className={cn(SELECT_TRIGGER, value !== null && "text-lux-gold")}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          className="theme-lux ring-lux-cream/12"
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

// Le contenu du panneau : les cinq listes éditent un brouillon, que « Appliquer » envoie et que « Réinitialiser » vide
// (sans l'envoyer). Il naît à l'ouverture du panneau : le brouillon repart toujours des filtres de l'URL.
function PropertiesFiltersForm({
  initial,
  typeOptions,
  categoryOptions,
  optionsDisabled,
  hide,
  onApply,
  onClose,
}: {
  hide: readonly HideableFilter[]
  initial: PropertyFilters
  typeOptions: SelectFieldOption[]
  categoryOptions: SelectFieldOption[]
  optionsDisabled: boolean
  onApply: (filters: PropertyFilters) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const set = <K extends keyof PropertyFilters>(
    key: K,
    value: PropertyFilters[K]
  ) => setDraft((previous) => ({ ...previous, [key]: value }))

  return (
    <>
      {/* La croix et « Réinitialiser » dessinent la maquette, mais leur zone cliquable dépasse le dessin
          (marges négatives) : au moins 24 × 24 px, la cible minimale de WCAG 2.2 AA. */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <PopoverTitle className="text-sm font-semibold text-lux-cream">
          {PROPERTY.filter.title}
        </PopoverTitle>
        <button
          type="button"
          aria-label={PROPERTY.filter.close}
          onClick={onClose}
          className="-my-1.5 -mr-2 grid size-8 place-items-center rounded-md text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <XIcon aria-hidden="true" className="size-[15px]" />
        </button>
      </div>

      <div className="flex flex-col gap-3.5 border-y border-lux-cream/12 p-4">
        <FilterSelect
          label={PROPERTY.filter.type.label}
          allLabel={PROPERTY.filter.type.all}
          items={typeOptions}
          value={draft.typeId}
          onValueChange={(next) => set("typeId", next)}
          disabled={optionsDisabled}
        />
        <FilterSelect
          label={PROPERTY.filter.category.label}
          allLabel={PROPERTY.filter.category.all}
          items={categoryOptions}
          value={draft.categoryId}
          onValueChange={(next) => set("categoryId", next)}
          disabled={optionsDisabled}
        />
        <FilterSelect
          label={PROPERTY.filter.commercialMode.label}
          allLabel={PROPERTY.filter.commercialMode.all}
          items={MODE_ITEMS}
          value={draft.commercialMode}
          onValueChange={(next) =>
            set("commercialMode", next as PropertyCommercialMode | null)
          }
        />
        {hide.includes("isAvailable") ? null : (
          <FilterSelect
            label={PROPERTY.filter.availability.label}
            allLabel={PROPERTY.filter.availability.all}
            items={AVAILABILITY_ITEMS}
            value={toChoice(draft.isAvailable)}
            onValueChange={(next) => set("isAvailable", fromChoice(next))}
          />
        )}
        {hide.includes("isOnline") ? null : (
          <FilterSelect
            label={PROPERTY.filter.online.label}
            allLabel={PROPERTY.filter.online.all}
            items={ONLINE_ITEMS}
            value={toChoice(draft.isOnline)}
            onValueChange={(next) => set("isOnline", fromChoice(next))}
          />
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          className="-mx-2 -my-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          {PROPERTY.filter.reset}
        </button>
        <Button
          type="button"
          onClick={() => onApply(draft)}
          className="h-auto rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
        >
          {PROPERTY.filter.apply}
        </Button>
      </div>
    </>
  )
}

// Le bouton « Filtres » et son panneau (maquette `R5PJu`, 320 px) : type, catégorie, mode de
// commercialisation, disponibilité et mise en ligne. Les choix de « Type » et « Catégorie » viennent de
// l'API (`usePropertyOptions`), jamais d'une liste écrite ici. « Appliquer » envoie les filtres (retour en
// page 1) et ferme le panneau.
export function PropertiesFilters({
  value,
  typeOptions,
  categoryOptions,
  optionsPending,
  hide = NO_HIDDEN_FILTERS,
  onApply,
}: {
  // Les listes à ne pas montrer (aucune par défaut).
  hide?: readonly HideableFilter[]
  // Les filtres en cours, ceux de l'URL.
  value: PropertyFilters
  typeOptions: SelectFieldOption[]
  categoryOptions: SelectFieldOption[]
  // Les listes de types et de catégories chargent encore.
  optionsPending: boolean
  onApply: (filters: PropertyFilters) => void
}) {
  const [open, setOpen] = useState(false)
  const activeCount = countActive(value, hide)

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
        {PROPERTY.filter.button}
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
              {PROPERTY.filter.active(activeCount)}
            </span>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-80 gap-0 rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <PropertiesFiltersForm
          initial={value}
          typeOptions={typeOptions}
          categoryOptions={categoryOptions}
          optionsDisabled={optionsPending}
          hide={hide}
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
