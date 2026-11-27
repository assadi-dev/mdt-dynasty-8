"use client"

import { PlusIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { useZoneRowActions } from "../hooks/use-zone-row-actions"
import { useZonesSelectionActions } from "../hooks/use-zones-selection-actions"
import { useZonesTable } from "../hooks/use-zones-table"
import type { ResourceAbilities } from "../types/charges"
import { ZoneFormModal } from "./modal/zone-form-modal"
import { RemoveZonesAction } from "./selection-actions/remove-zones-action"
import { createZoneColumns } from "./table/zone-columns"
import { ZonesEmpty } from "./table/zones-empty"

// Le nom d'une ligne pour sa case à cocher : une fonction de module, de référence stable (une fonction
// écrite dans le rendu reconstruirait les colonnes, donc les cellules et leur focus, à chaque rendu).
const getZoneLabel = (zone: ZoneWithUsage) => zone.name

// L'onglet « Secteurs » : le tableau partagé, branché sur `GET /api/v1/zones` (la table `zones`). Recherche
// (nom et description), tri par nom ou par date d'ajout (un clic sur l'en-tête, croissant puis
// décroissant), page, taille de page et sélection passent par `useZonesTable`, donc par l'URL. « Ajouter un
// secteur » (le seul bouton or plein) ouvre la fenêtre d'ajout. Le menu « ⋮ » de la ligne modifie ou
// supprime ; cocher des lignes ouvre la barre d'actions groupées. Les cases n'apparaissent que si
// « Supprimer » est permis. Pas de simulateur : un secteur n'a pas de valeur à simuler.
export function ZonesSection({
  abilities,
  tabs,
}: {
  abilities: ResourceAbilities
  // Les onglets de la page, posés au début de la barre d'outils.
  tabs: React.ReactNode
}) {
  const list = useZonesTable()
  const actions = useZonesSelectionActions({ onDeleted: list.clearSelection })
  const rowActions = useZoneRowActions({ onRemoved: list.deselect })
  const modal = useModalController()

  const columns = useMemo(
    () => createZoneColumns({ abilities, actions: rowActions }),
    [abilities, rowActions]
  )

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large,
  // comme les fenêtres des marges et des taxes.
  const openCreate = () =>
    modal.open({
      components: <ZoneFormModal />,
      size: "lg",
      contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
      disablePointerDismissal: true,
    })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem className="min-w-0">
          <DataTable
            label={ZONE.table.label}
            columns={columns}
            data={list.zones}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <ZonesEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            leading={tabs}
            search={ZONE.search}
            toolbar={
              abilities.canCreate ? (
                <Button
                  type="button"
                  onClick={openCreate}
                  className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                >
                  <PlusIcon className="size-4" />
                  {ZONE.button.create}
                </Button>
              ) : null
            }
            selectable={abilities.canDelete}
            getRowLabel={getZoneLabel}
          />
        </RevealItem>
      </Reveal>

      {abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          offPageCount={list.offPageCount}
          onClear={list.clearSelection}
        >
          <RemoveZonesAction zones={list.selected} onRequest={actions.remove} />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
