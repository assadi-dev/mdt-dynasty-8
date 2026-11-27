"use client"

import { PlusIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { usePropertyCategoriesSelectionActions } from "../hooks/use-property-categories-selection-actions"
import { usePropertyCategoriesTable } from "../hooks/use-property-categories-table"
import { usePropertyCategoryRowActions } from "../hooks/use-property-category-row-actions"
import type { ResourceAbilities } from "../types/classification"
import { PropertyCategoryFormModal } from "./modal/property-category-form-modal"
import { RemovePropertyCategoriesAction } from "./selection-actions/remove-property-categories-action"
import { SetPropertyCategoriesVisibilityAction } from "./selection-actions/set-property-categories-visibility-action"
import { PropertyCategoriesEmpty } from "./table/property-categories-empty"
import { createPropertyCategoryColumns } from "./table/property-category-columns"

// Le nom d'une ligne pour sa case à cocher : une fonction de module, de référence stable (une fonction
// écrite dans le rendu reconstruirait les colonnes, donc les cellules et leur focus, à chaque rendu).
const getCategoryLabel = (category: PropertyCategory) => category.name

// L'onglet « Catégories » : le tableau partagé, branché sur `GET /api/v1/property-categories`. Recherche
// (nom), tri, page, colonnes affichées et sélection passent par `usePropertyCategoriesTable`. « Ajouter une
// catégorie » (le seul bouton or plein) ouvre la fenêtre d'ajout. L'interrupteur d'une ligne affiche ou masque
// la catégorie dans le catalogue ; son menu « ⋮ » modifie ou supprime. Cocher des lignes ouvre la barre d'actions
// groupées (« Visible », qui ouvre une fenêtre à interrupteur Oui / Non, puis « Supprimer » toujours en dernier) ;
// les cases n'apparaissent que si l'une de ces actions est permise.
export function PropertyCategoriesSection({
  abilities,
  tabs,
}: {
  abilities: ResourceAbilities
  // Les onglets de la page, posés au début de la barre d'outils.
  tabs: React.ReactNode
}) {
  const list = usePropertyCategoriesTable()
  const actions = usePropertyCategoriesSelectionActions({
    onDone: list.clearSelection,
  })
  const rowActions = usePropertyCategoryRowActions({ onRemoved: list.deselect })
  const modal = useModalController()

  const columns = useMemo(
    () => createPropertyCategoryColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large, comme
  // les fenêtres de la page Marges et taxes.
  const openCreate = () =>
    modal.open({
      components: <PropertyCategoryFormModal />,
      size: "lg",
      contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={PROPERTY_CATEGORY.table.label}
            columns={columns}
            data={list.categories}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <PropertyCategoriesEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            leading={tabs}
            search={PROPERTY_CATEGORY.search}
            toolbar={
              abilities.canCreate ? (
                <Button
                  type="button"
                  onClick={openCreate}
                  className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                >
                  <PlusIcon className="size-4" />
                  {PROPERTY_CATEGORY.button.create}
                </Button>
              ) : null
            }
            selectable={abilities.canUpdate || abilities.canDelete}
            getRowLabel={getCategoryLabel}
          />
        </RevealItem>
      </Reveal>

      {abilities.canUpdate || abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {abilities.canUpdate ? (
            <SetPropertyCategoriesVisibilityAction
              categories={list.selected}
              onRequest={actions.setVisibility}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemovePropertyCategoriesAction
              categories={list.selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
