"use client"

import { PlusIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { useIsMobile } from "../hooks/use-is-mobile"
import { useTaxesSelectionActions } from "../hooks/use-taxes-selection-actions"
import { useTaxRowActions } from "../hooks/use-tax-row-actions"
import { useTaxesTable } from "../hooks/use-taxes-table"
import type { ResourceAbilities } from "../types/charges"
import { ChargeSimulator } from "./charge-simulator"
import { ChargeFab } from "./mobile/charge-fab"
import { TaxesMobileList } from "./mobile/taxes-mobile-list"
import { TaxFormModal } from "./modal/tax-form-modal"
import { RemoveTaxesAction } from "./selection-actions/remove-taxes-action"
import { createTaxColumns } from "./table/tax-columns"
import { TaxesEmpty } from "./table/taxes-empty"
import { TypeFilter } from "./table/type-filter"

// Le nom d'une ligne pour sa case à cocher : une fonction de module, de référence stable (une fonction
// écrite dans le rendu reconstruirait les colonnes, donc les cellules et leur focus, à chaque rendu).
const getTaxLabel = (tax: Tax) => tax.name

// L'onglet « Taxes » (maquette `R1eX4n`) : le tableau partagé, branché sur `GET /api/v1/taxes`, et le
// simulateur à sa droite. Recherche (nom et description), tri, page, colonnes affichées et sélection
// passent par `useTaxesTable`. « Ajouter une taxe » (le seul bouton or plein) ouvre la fenêtre d'ajout.
// Un clic sur une ligne la choisit pour le simulateur (la première, tant qu'aucune ne l'est) ; son
// menu « ⋮ » modifie ou supprime. Cocher des lignes ouvre la barre d'actions groupées ; les cases
// n'apparaissent que si « Supprimer » est permis. Dès `lg` le simulateur se pose à droite et suit le
// défilement ; en dessous, il passe sous le tableau. Sous `sm`, des cartes remplacent le tableau
// (`TaxesMobileList`) et « Ajouter une taxe » devient un bouton flottant.
export function TaxesSection({
  abilities,
  tabs,
}: {
  abilities: ResourceAbilities
  // Les onglets de la page, posés au début de la barre d'outils.
  tabs: React.ReactNode
}) {
  const list = useTaxesTable()
  const actions = useTaxesSelectionActions({ onDeleted: list.clearSelection })
  const rowActions = useTaxRowActions({ onRemoved: list.deselect })
  const modal = useModalController()
  const isMobile = useIsMobile()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const columns = useMemo(
    () => createTaxColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  // La ligne du simulateur : celle choisie si elle est encore affichée, sinon la première.
  const active =
    list.taxes.find(({ id }) => id === selectedId) ?? list.taxes[0] ?? null

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large,
  // comme la fenêtre des marges.
  const openCreate = () =>
    modal.open({
      components: <TaxFormModal />,
      size: "lg",
      contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5 max-sm:pb-20">
        <RevealItem className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            {isMobile ? (
              <TaxesMobileList
                list={list}
                abilities={abilities}
                rowActions={rowActions}
                tabs={tabs}
                activeId={active?.id}
                onSelect={(tax) => setSelectedId(tax.id)}
              />
            ) : (
              <DataTable
                label={TAX.table.label}
                columns={columns}
                data={list.taxes}
                controls={list.controls}
                total={list.total}
                pageCount={list.pageCount}
                isLoading={list.isPending}
                isRefetching={list.isRefetching}
                isError={list.isError}
                onRetry={() => list.refetch()}
                empty={
                  <TaxesEmpty
                    isFiltered={list.isFiltered}
                    onReset={list.resetFilters}
                  />
                }
                leading={tabs}
                search={TAX.search}
                filters={
                  <TypeFilter value={list.type} onValueChange={list.setType} />
                }
                toolbar={
                  abilities.canCreate ? (
                    <Button
                      type="button"
                      onClick={openCreate}
                      className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                    >
                      <PlusIcon className="size-4" />
                      {TAX.button.create}
                    </Button>
                  ) : null
                }
                selectable={abilities.canDelete}
                getRowLabel={getTaxLabel}
                onRowClick={(tax) => setSelectedId(tax.id)}
                activeRowId={active?.id}
              />
            )}
          </div>
          <ChargeSimulator
            kind="tax"
            item={
              active
                ? {
                    name: active.name,
                    value: active.value,
                    type: active.type,
                    // Une taxe s'ajoute toujours au prix.
                    operator: "increase",
                  }
                : null
            }
            className="lg:sticky lg:top-4 lg:w-[360px] lg:shrink-0"
          />
        </RevealItem>
      </Reveal>

      {isMobile && abilities.canCreate ? (
        <ChargeFab label={TAX.button.create} onClick={openCreate} />
      ) : null}

      {abilities.canDelete && !isMobile ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          <RemoveTaxesAction taxes={list.selected} onRequest={actions.remove} />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
