"use client"

import { cn } from "cn"
import { SearchCheck } from "lucide-react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Button } from "@/components/ui/button"
import { CATALOG } from "@/constants/catalog"

import {
  ALL_CHOICE,
  fromChoice,
  toAvailabilityFilter,
  toChoice,
  type PropertyFiltersDraft,
} from "../lib/property-filters"

const TEXTS = CATALOG.filters

// Les champs : 44 px de haut, rayon 6, le texte en Jost normal (maquette `WMevK`), posés sur les briques partagées des
// barres d'outils (`SearchField`, `MenuSelect`, 38 px et rayon 10 par défaut).
const FIELD = "h-11 rounded-md"
export const FILTER_SELECT_CLASS =
  "w-full rounded-md pl-3.5 font-lux-body font-normal data-[size=default]:h-11"

type Choice = { id: string; name: string }

// Un champ de filtre et, si `label` est donné, son intitulé visible au-dessus (le panneau du catalogue). L'intitulé est
// caché aux technologies d'assistance : le champ porte déjà le même nom (`aria-label`), il serait lu deux fois.
export function FilterField({
  label,
  className,
  children,
}: {
  label?: string
  className?: string
  children: React.ReactNode
}) {
  if (!label) return <>{children}</>
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <span
        aria-hidden
        className="font-lux-body text-[10.5px] tracking-[0.18em] text-lux-text-dim uppercase"
      >
        {label}
      </span>
      {children}
    </div>
  )
}

// Les quatre champs de filtre des biens — la recherche d'une adresse, le type de bien, la catégorie et la disponibilité —,
// **communs à la Galerie de l'accueil** (dans son menu « Filtres ») **et au catalogue complet** (dans son panneau, avec
// le tri en plus). Le composant ne fait qu'éditer le brouillon (`draft`, `onChange`) : l'appelant décide quand il
// s'applique (« Valider ») et où le pose la mise en page (il rend un fragment, chaque champ est un enfant direct de
// l'appelant, sa colonne ou sa grille).
//
// Les choix du type et de la catégorie sont ceux qui sont **visibles** (`types`, `categories`, lus en base) ; le premier,
// « Tous les types » ou « Toutes les catégories », ne pose aucun filtre. `labelled` : un intitulé visible au-dessus de
// chaque champ (`FilterField`).
export function PropertyFiltersFields({
  draft,
  onChange,
  types,
  categories,
  labelled = false,
  className,
}: {
  draft: PropertyFiltersDraft
  onChange: (draft: PropertyFiltersDraft) => void
  types: Choice[]
  categories: Choice[]
  labelled?: boolean
  // Posée sur chaque champ (ou son bloc intitulé) : sa place dans la grille de l'appelant.
  className?: { search?: string; field?: string }
}) {
  const typeItems = [
    { value: ALL_CHOICE, label: TEXTS.allTypes },
    ...types.map((type) => ({ value: type.id, label: type.name })),
  ]
  const categoryItems = [
    { value: ALL_CHOICE, label: TEXTS.allCategories },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ]
  const availabilityItems = [
    { value: ALL_CHOICE, label: TEXTS.allAvailabilities },
    { value: "true", label: TEXTS.available },
    { value: "false", label: TEXTS.unavailable },
  ]
  const label = (text: string) => (labelled ? text : undefined)

  return (
    <>
      <FilterField label={label(TEXTS.search)} className={className?.search}>
        <SearchField
          value={draft.search}
          onChange={(search) => onChange({ ...draft, search })}
          label={TEXTS.search}
          placeholder={TEXTS.searchPlaceholder}
          inputClassName={FIELD}
        />
      </FilterField>
      <FilterField label={label(TEXTS.type)} className={className?.field}>
        <MenuSelect
          label={TEXTS.type}
          items={typeItems}
          value={toChoice(draft.typeId)}
          onValueChange={(typeId) =>
            onChange({ ...draft, typeId: fromChoice(typeId) })
          }
          className={FILTER_SELECT_CLASS}
        />
      </FilterField>
      <FilterField label={label(TEXTS.category)} className={className?.field}>
        <MenuSelect
          label={TEXTS.category}
          items={categoryItems}
          value={toChoice(draft.categoryId)}
          onValueChange={(categoryId) =>
            onChange({ ...draft, categoryId: fromChoice(categoryId) })
          }
          className={FILTER_SELECT_CLASS}
        />
      </FilterField>
      <FilterField
        label={label(TEXTS.availability)}
        className={className?.field}
      >
        <MenuSelect
          label={TEXTS.availability}
          items={availabilityItems}
          value={toChoice(draft.isAvailable)}
          onValueChange={(isAvailable) =>
            onChange({
              ...draft,
              isAvailable: toAvailabilityFilter(isAvailable),
            })
          }
          className={FILTER_SELECT_CLASS}
        />
      </FilterField>
    </>
  )
}

// « Valider » : le bouton or plein qui soumet le formulaire des filtres (le seul bouton or de la Galerie comme du
// catalogue). Entrée dans la recherche le soumet aussi : c'est un vrai `submit`.
export function PropertyFiltersSubmit({ className }: { className?: string }) {
  return (
    <Button
      type="submit"
      className={cn(
        "h-11 w-full gap-2.25 rounded-md border-0 bg-lux-gold px-5 font-lux-body text-[12.5px] font-semibold tracking-[0.4px] text-lux-ink hover:bg-lux-gold-soft focus-visible:shadow-lux-focus focus-visible:ring-0",
        className
      )}
    >
      <SearchCheck aria-hidden className="size-3.75" />
      {TEXTS.submit}
    </Button>
  )
}
