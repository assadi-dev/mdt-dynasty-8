"use client"

import { cn } from "cn"
import { ArrowDownUp } from "lucide-react"
import { useState } from "react"

import {
  FILTER_SELECT_CLASS,
  FilterField,
  PropertyFiltersFields,
  PropertyFiltersSubmit,
} from "@/app/(public)/catalog/components/property-filters-fields"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { CATALOG } from "@/constants/catalog"

import {
  CATALOG_SORTS,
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

// La grille du panneau : une colonne sur mobile, deux dès `sm` (la recherche et « Valider » sur toute la largeur), puis
// une seule rangée dès `xl` (la recherche plus large, « Valider » à sa taille).
const GRID =
  "grid grid-cols-1 items-end gap-x-4 gap-y-4.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))_auto]"
const WIDE = "sm:col-span-2 xl:col-span-1"

// Le panneau de filtres du catalogue (`Zb8gZ` « Filter Panel », maquette `cD4Ck`) : **plus de poids que la barre de la
// Galerie** — un bloc à part, fond `surface-1`, rayon 8, liseré or à 20 %, chaque champ avec son intitulé visible.
// Mêmes champs que la Galerie (`PropertyFiltersFields` : recherche d'une adresse, type de bien, catégorie,
// disponibilité), **plus « Trier par »**, puis « Valider », le seul bouton or de la page.
//
// Les filtres **s'appliquent à « Valider »** (ou Entrée dans la recherche), jamais à la frappe : le panneau tient un
// brouillon, parti des filtres de l'URL (`initial`), et le rend à `onApply`. Quand les filtres appliqués changent
// (`syncKey` : « Valider », le bouton retour, « Effacer les filtres »), le brouillon repart de la nouvelle URL, sans
// remonter le formulaire : le focus reste sur « Valider ».
//
// Pas de flou d'arrière-plan : le fond est plein, rien de coûteux au défilement sur mobile.
export function CatalogFiltersPanel({
  initial,
  syncKey,
  types,
  categories,
  onApply,
  className,
}: {
  initial: CatalogFiltersDraft
  // Change avec les filtres appliqués (l'URL) : le brouillon s'y remet.
  syncKey: string
  types: Choice[]
  categories: Choice[]
  onApply: (draft: CatalogFiltersDraft) => void
  className?: string
}) {
  const [draft, setDraft] = useState(initial)
  // L'état se règle pendant le rendu, sans effet (https://react.dev/learn/you-might-not-need-an-effect) : le brouillon
  // suit l'URL dès qu'elle change.
  const [syncedKey, setSyncedKey] = useState(syncKey)
  if (syncedKey !== syncKey) {
    setSyncedKey(syncKey)
    setDraft(initial)
  }

  return (
    <form
      role="search"
      aria-label={TEXTS.label}
      onSubmit={(event) => {
        event.preventDefault()
        onApply(draft)
      }}
      className={cn(
        "rounded-lg border border-lux-gold/20 bg-lux-surface-1 p-4 sm:p-6",
        GRID,
        className
      )}
    >
      <PropertyFiltersFields
        labelled
        draft={draft}
        onChange={(filters) => setDraft({ ...draft, ...filters })}
        types={types}
        categories={categories}
        className={{ search: WIDE }}
      />
      <FilterField label={TEXTS.sort}>
        <MenuSelect
          label={TEXTS.sort}
          icon={ArrowDownUp}
          items={SORT_ITEMS}
          value={draft.sort}
          onValueChange={(sort) => {
            if (isCatalogSort(sort)) setDraft({ ...draft, sort })
          }}
          className={FILTER_SELECT_CLASS}
        />
      </FilterField>
      <PropertyFiltersSubmit className={cn(WIDE, "xl:w-auto")} />
    </form>
  )
}
