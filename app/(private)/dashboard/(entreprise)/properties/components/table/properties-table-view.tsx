"use client"

import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { PropertiesEmpty } from "@/components/shared/Properties/properties-empty"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { PROPERTY } from "@/constants/property"

import { usePropertiesSelectionActions } from "../../hooks/use-properties-selection-actions"
import { usePropertiesTable } from "../../hooks/use-properties-table"
import { usePropertyOptions } from "../../hooks/use-property-options"
import { usePropertyRowActions } from "../../hooks/use-property-row-actions"
import type {
  PropertyAbilities,
  PropertyScope,
  PropertyView,
} from "../../types/property"
import { PropertiesFilters } from "../properties-filters"
import { PropertiesViewToggle } from "../properties-view-toggle"
import { PropertyAddLink } from "../property-add-link"
import { RemovePropertiesAction } from "../selection-actions/remove-properties-action"
import { SetAvailablePropertiesAction } from "../selection-actions/set-available-properties-action"
import { SetOnlinePropertiesAction } from "../selection-actions/set-online-properties-action"
import { createPropertyColumns } from "./property-columns"

// Le nom d'un bien pour sa case (« Sélectionner la ligne Villa Aurore »). Fonction de module : une
// référence stable.
const getRowLabel = (property: { name: string }) => property.name

// La liste que la page « Biens disponibles » n'a pas dans son panneau de filtres : « En ligne ».
const AVAILABLE_HIDDEN_FILTERS = ["isOnline"] as const

// Un id de la liste de choix vers son nom.
const toNames = (options: { value: string; label: string }[]) =>
  new Map(options.map(({ value, label }) => [value, label]))

// La vue tableau de la page Biens (maquette `ohrcM`, la vue par défaut) : le tableau partagé, branché sur
// `GET /api/v1/properties`. Recherche, filtres, tri, page et colonnes affichées passent par
// `usePropertiesTable`. La barre d'outils, de gauche à droite : la recherche, puis le sélecteur de vue,
// « Filtres » (panneau à cinq listes), « Colonnes » et « Ajouter » (le seul bouton or plein, qui mène à
// l'éditeur). Cocher des biens ouvre la barre d'actions groupées.
//
// `scope` `"available"` : la même vue pour la page « Biens disponibles » : tous les biens, disponibles ou non, sans la
// colonne « En ligne » ni la colonne d'actions, un panneau de filtres sans « En ligne », ni « Ajouter », ni cases à
// cocher ni barre d'actions groupées. Seul l'interrupteur « Disponible » agit, pour qui y a droit.
export function PropertiesTableView({
  abilities,
  view,
  onViewChange,
  scope = "all",
}: {
  abilities: PropertyAbilities
  view: PropertyView
  onViewChange: (view: PropertyView) => void
  scope?: PropertyScope
}) {
  const available = scope === "available"
  const list = usePropertiesTable(scope)
  const options = usePropertyOptions()
  const rowActions = usePropertyRowActions({ onRemoved: list.deselect })
  const actions = usePropertiesSelectionActions({
    onDeleted: list.clearSelection,
    onUpdated: list.clearSelection,
  })

  // Les listes de choix donnent aux colonnes le nom du type et de la catégorie de chaque bien.
  const { typeOptions, categoryOptions } = options
  const columns = useMemo(
    () =>
      createPropertyColumns({
        typeNames: toNames(typeOptions),
        categoryNames: toNames(categoryOptions),
        abilities,
        actions: rowActions,
        scope,
      }),
    [typeOptions, categoryOptions, abilities, rowActions, scope]
  )

  // Les cases et la barre d'actions s'ouvrent dès que l'une des actions groupées est permise.
  const canSelect =
    !available &&
    (abilities.canUpdate ||
      abilities.canDelete ||
      abilities.canUpdateAvailability)
  // Une action groupée ne s'affiche que si elle change quelque chose parmi les biens cochés.
  const { selected } = list
  const someUnavailable = selected.some((property) => !property.isAvailable)
  const someAvailable = selected.some((property) => property.isAvailable)
  const someOffline = selected.some((property) => !property.isOnline)
  const someOnline = selected.some((property) => property.isOnline)

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={
              available ? PROPERTY.available.tableLabel : PROPERTY.table.label
            }
            columns={columns}
            data={list.properties}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <PropertiesEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
                {...(available && {
                  title: PROPERTY.available.emptyTitle,
                  description: PROPERTY.available.emptyDescription,
                })}
              />
            }
            search={{
              ...PROPERTY.search,
              className: "sm:w-[400px]",
            }}
            selectable={canSelect}
            getRowLabel={getRowLabel}
            rowClassName="h-[68px]"
            filters={
              <>
                <PropertiesViewToggle
                  value={view}
                  onValueChange={onViewChange}
                />
                <PropertiesFilters
                  value={list.filters}
                  typeOptions={typeOptions}
                  categoryOptions={categoryOptions}
                  optionsPending={options.isPending}
                  hide={available ? AVAILABLE_HIDDEN_FILTERS : undefined}
                  onApply={list.setFilters}
                />
              </>
            }
            toolbar={
              abilities.canCreate && !available ? <PropertyAddLink /> : null
            }
          />
        </RevealItem>
      </Reveal>

      {canSelect ? (
        <SelectionActionBar
          selectedCount={selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {/* L'ordre : l'état d'abord (disponibilité, puis mise en ligne), et **la suppression toujours en
              dernier** (`convention-requetes.md`, « Sélection multiple »). */}
          {abilities.canUpdateAvailability && someUnavailable ? (
            <SetAvailablePropertiesAction
              properties={selected}
              isAvailable
              disabled={actions.isPending}
              onRequest={actions.setAvailable}
            />
          ) : null}
          {abilities.canUpdateAvailability && someAvailable ? (
            <SetAvailablePropertiesAction
              properties={selected}
              isAvailable={false}
              disabled={actions.isPending}
              onRequest={actions.setAvailable}
            />
          ) : null}
          {abilities.canUpdate && someOffline ? (
            <SetOnlinePropertiesAction
              properties={selected}
              isOnline
              disabled={actions.isPending}
              onRequest={actions.setOnline}
            />
          ) : null}
          {abilities.canUpdate && someOnline ? (
            <SetOnlinePropertiesAction
              properties={selected}
              isOnline={false}
              disabled={actions.isPending}
              onRequest={actions.setOnline}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemovePropertiesAction
              properties={selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
