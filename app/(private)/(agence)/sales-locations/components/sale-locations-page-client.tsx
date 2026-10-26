"use client"

import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useSaleLocationOptions } from "../hooks/use-sale-location-options"
import { useSaleLocationRowActions } from "../hooks/use-sale-location-row-actions"
import { useSaleLocationsSelectionActions } from "../hooks/use-sale-locations-selection-actions"
import { useSaleLocationsTable } from "../hooks/use-sale-locations-table"
import type { SaleLocationAbilities } from "../types/sale-location"
import { RemoveSaleLocationsAction } from "./selection-actions/remove-sale-locations-action"
import { SaleLocationsFilters } from "./sale-locations-filters"
import { createSaleLocationColumns } from "./table/sale-location-columns"
import { SaleLocationsEmpty } from "./table/sale-locations-empty"

// Le nom d'une ligne pour sa case (« Sélectionner la ligne Eli House — Mitch Crown »). Fonction de module :
// une référence stable.
const getRowLabel = (saleLocation: SaleLocation) =>
  `${saleLocation.property.name} — ${toFullName(saleLocation.client)}`

// La page « Locations - Ventes » (maquette `QJktN`) : le tableau partagé, branché sur
// `GET /api/v1/sale-locations`. Recherche, filtres, tri, page et colonnes affichées passent par
// `useSaleLocationsTable`. La barre d'outils, de gauche à droite : la recherche (bien, client, n° de clé…),
// « Filtres » (catégorie, type, statut) et « Colonnes ». Cocher des lignes ouvre la barre d'actions groupées
// (« Supprimer », avec le droit de suppression). « Ajouter » (le seul bouton or plein) viendra avec le
// formulaire en trois étapes.
export function SaleLocationsPageClient({
  abilities,
}: {
  abilities: SaleLocationAbilities
}) {
  const list = useSaleLocationsTable()
  const options = useSaleLocationOptions()
  const rowActions = useSaleLocationRowActions()
  const actions = useSaleLocationsSelectionActions({
    onDeleted: list.clearSelection,
  })

  const columns = useMemo(
    () => createSaleLocationColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={SALE_LOCATION.table.label}
            columns={columns}
            data={list.saleLocations}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <SaleLocationsEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            search={{
              ...SALE_LOCATION.search,
              className: "sm:w-[400px]",
            }}
            selectable={abilities.canDelete}
            getRowLabel={getRowLabel}
            rowClassName="h-[68px]"
            filters={
              <SaleLocationsFilters
                value={list.filters}
                categoryOptions={options.categoryOptions}
                typeOptions={options.typeOptions}
                optionsPending={options.isPending}
                onApply={list.setFilters}
              />
            }
          />
        </RevealItem>
      </Reveal>

      {abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          onClear={list.clearSelection}
        >
          <RemoveSaleLocationsAction
            saleLocations={list.selected}
            onRequest={actions.remove}
          />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
