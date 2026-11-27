"use client"

import { PlusIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { usePropertyTypeRowActions } from "../hooks/use-property-type-row-actions"
import { usePropertyTypesSelectionActions } from "../hooks/use-property-types-selection-actions"
import { usePropertyTypesTable } from "../hooks/use-property-types-table"
import type { ResourceAbilities } from "../types/classification"
import { PropertyTypeFormModal } from "./modal/property-type-form-modal"
import { RemovePropertyTypesAction } from "./selection-actions/remove-property-types-action"
import { SetPropertyTypesVisibilityAction } from "./selection-actions/set-property-types-visibility-action"
import { createPropertyTypeColumns } from "./table/property-type-columns"
import { PropertyTypesEmpty } from "./table/property-types-empty"
import { VisibilityFilter } from "./table/visibility-filter"

// Le nom d'une ligne pour sa case à cocher : une fonction de module, de référence stable (une fonction
// écrite dans le rendu reconstruirait les colonnes, donc les cellules et leur focus, à chaque rendu).
const getTypeLabel = (type: PropertyType) => type.name

// L'onglet « Types » : le tableau partagé, branché sur `GET /api/v1/property-types`. Recherche (nom), tri,
// page, colonnes affichées, filtre « Visibilité » et sélection passent par `usePropertyTypesTable`.
// « Ajouter un type » (le seul bouton or plein) ouvre la fenêtre d'ajout. L'interrupteur d'une ligne
// affiche ou masque le type dans le catalogue ; son menu « ⋮ » modifie ou supprime. Cocher des lignes ouvre
// la barre d'actions groupées (« Visible », qui ouvre une fenêtre à interrupteur Oui / Non, puis « Supprimer »
// toujours en dernier) ; les cases n'apparaissent que si l'une de ces actions est permise.
export function PropertyTypesSection({
  abilities,
  tabs,
}: {
  abilities: ResourceAbilities
  // Les onglets de la page, posés au début de la barre d'outils.
  tabs: React.ReactNode
}) {
  const list = usePropertyTypesTable()
  const actions = usePropertyTypesSelectionActions({
    onDone: list.clearSelection,
  })
  const rowActions = usePropertyTypeRowActions({ onRemoved: list.deselect })
  const modal = useModalController()

  const columns = useMemo(
    () => createPropertyTypeColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large, comme
  // les fenêtres de la page Marges et taxes.
  const openCreate = () =>
    modal.open({
      components: <PropertyTypeFormModal />,
      size: "lg",
      contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={PROPERTY_TYPE.table.label}
            columns={columns}
            data={list.types}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <PropertyTypesEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            leading={tabs}
            search={PROPERTY_TYPE.search}
            filters={
              <VisibilityFilter
                value={list.isVisible}
                onValueChange={list.setIsVisible}
              />
            }
            toolbar={
              abilities.canCreate ? (
                <Button
                  type="button"
                  onClick={openCreate}
                  className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                >
                  <PlusIcon className="size-4" />
                  {PROPERTY_TYPE.button.create}
                </Button>
              ) : null
            }
            selectable={abilities.canUpdate || abilities.canDelete}
            getRowLabel={getTypeLabel}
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
            <SetPropertyTypesVisibilityAction
              types={list.selected}
              onRequest={actions.setVisibility}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemovePropertyTypesAction
              types={list.selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
