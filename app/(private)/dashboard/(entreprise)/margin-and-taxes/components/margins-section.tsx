"use client"

import { PlusIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useIsMobile } from "../hooks/use-is-mobile"
import { useMarginRowActions } from "../hooks/use-margin-row-actions"
import { useMarginsSelectionActions } from "../hooks/use-margins-selection-actions"
import { useMarginsTable } from "../hooks/use-margins-table"
import type { MarginAbilities } from "../types/charges"
import { ChargeSimulator } from "./charge-simulator"
import { ChargeFab } from "./mobile/charge-fab"
import { MarginsMobileList } from "./mobile/margins-mobile-list"
import {
  MARGIN_FORM_MODAL_CLASS,
  MarginFormModal,
} from "./modal/margin-form-modal"
import { AssignMarginsZoneAction } from "./selection-actions/assign-margins-zone-action"
import { RemoveMarginsAction } from "./selection-actions/remove-margins-action"
import { createMarginColumns } from "./table/margin-columns"
import { MarginsEmpty } from "./table/margins-empty"
import { MarginsFilters } from "./table/margins-filters"

// Le nom d'une ligne pour sa case à cocher : une fonction de module, de référence stable (une fonction
// écrite dans le rendu reconstruirait les colonnes, donc les cellules et leur focus, à chaque rendu).
const getMarginLabel = (margin: TransactionType) => margin.name

// L'onglet « Marges » (maquette `s1MplV`) : le tableau partagé, branché sur `GET /api/v1/transaction-types`,
// et le simulateur à sa droite. Recherche, panneau « Filtres » (secteur et sens), tri, page, colonnes affichées et sélection
// passent par `useMarginsTable`. « Ajouter une marge » (le seul bouton or plein) ouvre la fenêtre
// d'ajout. Un clic sur une ligne la choisit pour le simulateur (la première, tant qu'aucune ne l'est) ;
// son menu « ⋮ » l'affecte à un secteur, la modifie ou la supprime. Cocher des lignes ouvre la barre d'actions
// groupées (« Affecter à un secteur », « Supprimer ») ; les cases n'apparaissent que si l'une des deux est permise. Dès `lg` le simulateur se pose à droite et suit le
// défilement ; en dessous, il passe sous le tableau. Sous `sm`, des cartes remplacent le tableau
// (`MarginsMobileList`, maquette `ONIoK`) et « Ajouter une marge » devient un bouton flottant.
export function MarginsSection({
  abilities,
  tabs,
}: {
  abilities: MarginAbilities
  // Les onglets de la page, sur leur propre rangée au-dessus de la barre d'outils.
  tabs: React.ReactNode
}) {
  const list = useMarginsTable()
  const actions = useMarginsSelectionActions({ onDone: list.clearSelection })
  const rowActions = useMarginRowActions({ onRemoved: list.deselect })
  const modal = useModalController()
  const isMobile = useIsMobile()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const columns = useMemo(
    () => createMarginColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  // Les cases à cocher et la barre d'actions groupées n'existent que si l'une de leurs actions est permise.
  const canSelect = abilities.canAssignZone || abilities.canDelete

  // La ligne du simulateur : celle choisie si elle est encore affichée, sinon la première.
  const active =
    list.margins.find(({ id }) => id === selectedId) ?? list.margins[0] ?? null

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large
  // (maquette `o9VV7`), un peu plus que `lg`.
  const openCreate = () =>
    modal.open({
      components: <MarginFormModal />,
      size: "lg",
      contentClassName: MARGIN_FORM_MODAL_CLASS,
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5 max-sm:pb-20">
        <RevealItem className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            {isMobile ? (
              <MarginsMobileList
                list={list}
                abilities={abilities}
                rowActions={rowActions}
                tabs={tabs}
                activeId={active?.id}
                onSelect={(margin) => setSelectedId(margin.id)}
              />
            ) : (
              <DataTable
                label={MARGIN.table.label}
                columns={columns}
                data={list.margins}
                controls={list.controls}
                total={list.total}
                pageCount={list.pageCount}
                isLoading={list.isPending}
                isRefetching={list.isRefetching}
                isError={list.isError}
                onRetry={() => list.refetch()}
                empty={
                  <MarginsEmpty
                    isFiltered={list.isFiltered}
                    onReset={list.resetFilters}
                  />
                }
                leading={tabs}
                search={MARGIN.search}
                filters={
                  <MarginsFilters
                    value={{ operator: list.operator, zoneIds: list.zoneIds }}
                    onApply={list.setFilters}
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
                      {MARGIN.button.create}
                    </Button>
                  ) : null
                }
                selectable={canSelect}
                getRowLabel={getMarginLabel}
                onRowClick={(margin) => setSelectedId(margin.id)}
                activeRowId={active?.id}
              />
            )}
          </div>
          <ChargeSimulator
            kind="margin"
            item={active}
            className="lg:sticky lg:top-4 lg:w-[360px] lg:shrink-0"
          />
        </RevealItem>
      </Reveal>

      {isMobile && abilities.canCreate ? (
        <ChargeFab label={MARGIN.button.create} onClick={openCreate} />
      ) : null}

      {canSelect && !isMobile ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          {abilities.canAssignZone ? (
            <AssignMarginsZoneAction
              margins={list.selected}
              onRequest={actions.assignZone}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemoveMarginsAction
              margins={list.selected}
              onRequest={actions.remove}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
