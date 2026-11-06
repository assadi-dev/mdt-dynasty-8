"use client"

import { cn } from "cn"

import { CatalogPanel } from "@/app/(public)/catalog/components/catalog-panel"
import {
  FILTER_INPUT_CLASS,
  FILTER_SELECT_CLASS,
} from "@/app/(public)/catalog/components/filter-field"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { CATALOG } from "@/constants/catalog"

import {
  CATALOG_DECORATOR_SORT_KEYS,
  isCatalogDecoratorSort,
  type CatalogDecoratorSort,
} from "../../services/catalog-decorators.utils"

const TEXTS = CATALOG.decoratorsPage.panel

// Les choix du tri, dans l'ordre du menu (`CATALOG_DECORATOR_SORTS`) : ajouter un tri, c'est une entrée dans la table et
// son libellé.
const SORT_ITEMS = CATALOG_DECORATOR_SORT_KEYS.map((sort) => ({
  value: sort,
  label: TEXTS.sorts[sort],
}))

// Le panneau de la page publique des décorateurs (capture fournie par l'utilisateur) : le cadre partagé de `/properties`
// (`CatalogPanel`), la recherche à gauche, le tri à droite. **Ni liste des styles, ni « Valider »** (décision de
// l'utilisateur) : la recherche part d'elle-même 500 ms après la dernière frappe, le tri tout de suite
// (`useCatalogDecoratorsList`). Entrée dans le champ ne fait rien de plus (le formulaire ne recharge pas la page).
//
// Le panneau ne tient aucun état : le champ affiche la recherche de l'URL, la liste le tri de l'URL.
//
// Une colonne sur mobile (le champ en pleine largeur, puis la liste), une rangée dès `sm`.
export function DecoratorsSearchPanel({
  search,
  sort,
  onSearchChange,
  onSortChange,
  className,
}: {
  search: string
  sort: CatalogDecoratorSort
  onSearchChange: (search: string) => void
  onSortChange: (sort: CatalogDecoratorSort) => void
  className?: string
}) {
  return (
    <CatalogPanel
      label={TEXTS.label}
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
        className
      )}
    >
      <SearchField
        value={search}
        onChange={onSearchChange}
        label={TEXTS.search}
        placeholder={TEXTS.searchPlaceholder}
        className="sm:max-w-96"
        inputClassName={FILTER_INPUT_CLASS}
      />
      <div className="w-full sm:w-56 sm:shrink-0">
        <MenuSelect
          label={TEXTS.sort}
          items={SORT_ITEMS}
          value={sort}
          onValueChange={(value) => {
            if (isCatalogDecoratorSort(value)) onSortChange(value)
          }}
          className={FILTER_SELECT_CLASS}
        />
      </div>
    </CatalogPanel>
  )
}
