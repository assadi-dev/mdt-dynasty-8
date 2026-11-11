"use client"

import { cn } from "cn"
import { useState } from "react"

import { CatalogPanel } from "@/app/(public)/catalog/components/catalog-panel"
import { PropertySearchFilter } from "@/app/(public)/catalog/components/property-filters-fields"
import { CATALOG } from "@/constants/catalog"

import {
  countCatalogSelectorFilters,
  EMPTY_CATALOG_FILTERS,
  type CatalogFiltersDraft,
} from "../../services/catalog-properties.utils"
import { CatalogFiltersPopover } from "./catalog-filters-popover"

const TEXTS = CATALOG.properties.filters

type Choice = { id: string; name: string }

// La barre de filtres du catalogue (`Zb8gZ` « Filter Panel », maquette `cD4Ck`) : le cadre partagé `CatalogPanel` (fond
// `surface-1`, rayon 8, liseré or à 20 %, le même que le panneau de `/decorators`) avec **la recherche d'une adresse** et le
// bouton **« Filtres »**, qui ouvre un popover (`CatalogFiltersPopover`) avec le type de bien, la catégorie, la disponibilité
// et « Trier par », puis « Réinitialiser » et « Appliquer » (le seul bouton or de la page).
//
// Les filtres **s'appliquent à « Appliquer »** (popover) **ou à Entrée dans la recherche**, jamais à la frappe : le panneau
// tient un brouillon, parti des filtres de l'URL (`initial`), et le rend à `onApply`. Quand les filtres appliqués changent
// (`syncKey` : « Appliquer », le bouton retour, « Effacer les filtres »), le brouillon repart de la nouvelle URL, sans
// remonter le formulaire.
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
    <CatalogPanel
      label={TEXTS.label}
      onSubmit={() => onApply(draft)}
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4",
        className
      )}
    >
      <PropertySearchFilter
        draft={draft}
        onChange={(filters) => setDraft({ ...draft, ...filters })}
      />
      <CatalogFiltersPopover
        draft={draft}
        appliedCount={countCatalogSelectorFilters(initial)}
        types={types}
        categories={categories}
        onChange={setDraft}
        onApply={() => onApply(draft)}
        // Les listes remises à leur défaut, la recherche gardée : il reste à « Appliquer ».
        onReset={() =>
          setDraft({ ...EMPTY_CATALOG_FILTERS, search: draft.search })
        }
        // Refermer sans appliquer : les listes reviennent à ce qui est appliqué, la saisie de la recherche reste.
        onDismiss={() =>
          setDraft((current) => ({ ...initial, search: current.search }))
        }
      />
    </CatalogPanel>
  )
}
