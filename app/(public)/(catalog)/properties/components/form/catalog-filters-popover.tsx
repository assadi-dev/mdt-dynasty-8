"use client"

import {
  ArrowDownUp,
  ChevronDown,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react"
import { useState } from "react"

import {
  FILTER_SELECT_CLASS,
  FilterField,
} from "@/app/(public)/catalog/components/filter-field"
import {
  PropertyFiltersSubmit,
  PropertySelectFilters,
} from "@/app/(public)/catalog/components/property-filters-fields"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CATALOG } from "@/constants/catalog"

import {
  CATALOG_SORTS,
  countCatalogSelectorFilters,
  isCatalogSort,
  type CatalogFiltersDraft,
  type CatalogSort,
} from "../../services/catalog-properties.utils"

const TEXTS = CATALOG.properties.filters

type Choice = { id: string; name: string }

// Les choix du tri, dans l'ordre du menu (`CATALOG_SORTS`) : ajouter un tri, c'est une entrée ici et une dans la table.
const SORT_ITEMS = (Object.keys(CATALOG_SORTS) as CatalogSort[]).map(
  (sort) => ({ value: sort, label: TEXTS.sorts[sort] })
)

// Le bouton de la barre, du gabarit de celui de la Galerie de l'accueil (44 px de haut, rayon 6, texte en Jost) ; ouvert,
// fond et contour or. Pleine largeur sur mobile (la barre y est en colonne), à sa taille dès `sm`.
const TRIGGER =
  "h-11 w-full gap-2.5 rounded-md border-lux-cream/12 bg-lux-surface-1 px-4 font-lux-body text-[12.5px] font-semibold text-lux-cream hover:bg-lux-surface-3 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 aria-expanded:bg-lux-gold/16 sm:w-auto dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// « Réinitialiser » : un bouton de contour, de la hauteur d'« Appliquer » (le seul bouton or reste « Appliquer »).
const RESET =
  "h-11 w-full gap-2 rounded-md border-lux-cream/12 bg-transparent px-4 font-lux-body text-[12.5px] font-semibold text-lux-cream hover:bg-lux-surface-3 dark:border-lux-cream/12 dark:bg-transparent dark:hover:bg-lux-surface-3"

// Le popover : sur le thème lux (il s'ouvre dans un portail, hors de `.theme-lux`), 22 rem au plus et jamais plus large
// que l'écran moins les gouttières.
const PANEL =
  "theme-lux w-[min(22rem,calc(100vw-3rem))] gap-4 rounded-xl p-4 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"

// Le nombre sur le bouton : une pastille or, comme un compteur de filtres.
const BADGE =
  "grid size-5 place-items-center rounded-full bg-lux-gold text-[10.5px] leading-none font-semibold text-lux-ink"

// Les listes du catalogue — type de bien, catégorie, disponibilité et « Trier par » — **regroupées dans un popover** que
// le bouton « Filtres » de la barre ouvre. Il édite le brouillon du panneau (`draft`, `onChange`) : rien ne part avant
// « Appliquer » (`onApply`, qui referme le popover), et « Réinitialiser » (`onReset`) ne remet que ces listes à leur défaut,
// dans le brouillon — il faut ensuite « Appliquer ». Refermer le popover sans appliquer (Échap, un clic à côté, le bouton)
// abandonne ces choix (`onDismiss`) : le popover rouvre sur ce qui est appliqué, jamais sur un brouillon oublié.
//
// `appliedCount` (les listes **appliquées** qui ne sont pas à leur défaut) s'affiche sur le bouton : les filtres sont cachés
// dans le popover, il faut pouvoir voir qu'il y en a. Le formulaire de la barre (la recherche) est **hors** de ce popover :
// il s'ouvre dans un portail, et ses boutons sont de simples `button`, aucun ne soumet un formulaire.
export function CatalogFiltersPopover({
  draft,
  appliedCount,
  types,
  categories,
  onChange,
  onApply,
  onReset,
  onDismiss,
}: {
  draft: CatalogFiltersDraft
  appliedCount: number
  types: Choice[]
  categories: Choice[]
  onChange: (draft: CatalogFiltersDraft) => void
  onApply: () => void
  onReset: () => void
  onDismiss: () => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) onDismiss()
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label={
              appliedCount > 0 ? TEXTS.triggerActive(appliedCount) : undefined
            }
            className={TRIGGER}
          />
        }
      >
        <SlidersHorizontal aria-hidden className="size-3.75" />
        {TEXTS.trigger}
        {appliedCount > 0 && (
          <span aria-hidden className={BADGE}>
            {appliedCount}
          </span>
        )}
        <ChevronDown
          aria-hidden
          className="ml-auto size-4 text-lux-muted sm:ml-1"
        />
      </PopoverTrigger>
      <PopoverContent align="end" aria-label={TEXTS.panel} className={PANEL}>
        <div className="flex flex-col gap-4">
          <PropertySelectFilters
            labelled
            draft={draft}
            onChange={(filters) => onChange({ ...draft, ...filters })}
            types={types}
            categories={categories}
          />
          <FilterField label={TEXTS.sort}>
            <MenuSelect
              label={TEXTS.sort}
              icon={ArrowDownUp}
              items={SORT_ITEMS}
              value={draft.sort}
              onValueChange={(sort) => {
                if (isCatalogSort(sort)) onChange({ ...draft, sort })
              }}
              className={FILTER_SELECT_CLASS}
            />
          </FilterField>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={countCatalogSelectorFilters(draft) === 0}
            onClick={onReset}
            className={RESET}
          >
            <RotateCcw aria-hidden className="size-3.5" />
            {TEXTS.reset}
          </Button>
          <PropertyFiltersSubmit
            type="button"
            label={TEXTS.apply}
            onClick={() => {
              onApply()
              setOpen(false)
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
