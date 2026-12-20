"use client"

import { PlusIcon } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { toFullName } from "@/lib/full-name"

import { useDecoratorPanel } from "../hooks/use-decorator-panel"
import { useDecoratorRowActions } from "../hooks/use-decorator-row-actions"
import { useDecoratorsSelectionActions } from "../hooks/use-decorators-selection-actions"
import { useDecoratorsTable } from "../hooks/use-decorators-table"
import type { DecoratorAbilities } from "../types/decorator"
import { DecoratorDetailPanel } from "./detail/decorator-detail-panel"
import { RemoveDecoratorsAction } from "./selection-actions/remove-decorators-action"
import { createDecoratorColumns } from "./table/decorator-columns"
import { DecoratorsEmpty } from "./table/decorators-empty"

// La page Décorateurs (maquette `decorateurs.html`, `maquette/decisions/bo-decorateurs.md`) : le tableau
// partagé, branché sur `GET /api/v1/decorators`, et, à sa droite, le panneau de détail (`?decorator=<id>` dans
// l'URL), ouvert par l'avatar et le nom d'une ligne. Recherche, tri, page, colonnes affichées et sélection
// passent par `useDecoratorsTable`. « Ajouter un décorateur » (le seul bouton or plein, `decorator:create`)
// ouvre la fenêtre en trois étapes, la même que « Modifier la fiche ». Chaque ligne a son menu « ⋮ » (« Changer la
// photo », « Modifier », puis « Supprimer » en dernier) ; avec `decorator:read`, la colonne « Réalisations » ouvre la
// fiche « affiche de film » de ses images ; avec `decorator:delete`, les cases apparaissent et
// cocher des lignes ouvre la barre d'actions groupées. Le menu et la barre ouvrent les mêmes fenêtres ; le panneau n'a
// pas de pied d'actions (il garde la pastille « Changer la photo »).
export function DecoratorsPageClient({
  abilities,
}: {
  abilities: DecoratorAbilities
}) {
  const list = useDecoratorsTable()
  const actions = useDecoratorsSelectionActions({
    onDeleted: list.clearSelection,
  })
  const rowActions = useDecoratorRowActions({
    abilities,
    onRemoved: list.deselect,
  })
  const panel = useDecoratorPanel()

  const columns = useMemo(
    () =>
      createDecoratorColumns({
        abilities,
        actions: rowActions,
        // Désactivé en vue mobile : les lignes ne s'ouvrent pas.
        onOpen: panel.enabled ? panel.open : undefined,
      }),
    [abilities, rowActions, panel.enabled, panel.open]
  )

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem className="flex items-start">
          <div className="min-w-0 flex-1">
            <DataTable
              label={DECORATOR.table.label}
              columns={columns}
              data={list.decorators}
              controls={list.controls}
              total={list.total}
              pageCount={list.pageCount}
              isLoading={list.isPending}
              isRefetching={list.isRefetching}
              isError={list.isError}
              onRetry={() => list.refetch()}
              empty={
                <DecoratorsEmpty
                  isFiltered={list.isFiltered}
                  onReset={list.resetFilters}
                />
              }
              search={DECORATOR.search}
              toolbar={
                abilities.canCreate ? (
                  <Button
                    type="button"
                    onClick={rowActions.create}
                    className="h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:col-span-2 max-sm:w-full"
                  >
                    <PlusIcon className="size-4" />
                    {DECORATOR.button.create}
                  </Button>
                ) : null
              }
              selectable={abilities.canDelete}
              getRowLabel={toFullName}
              activeRowId={panel.id}
            />
          </div>
          {/* `initial={false}` : un lien `?decorator=` rouvre le panneau déjà en place, sans l'animer. La clé
              est fixe : passer d'un décorateur à un autre ne rejoue ni l'entrée ni la sortie. */}
          <AnimatePresence initial={false}>
            {panel.id ? (
              <DecoratorDetailPanel
                key="decorator-detail"
                id={panel.id}
                placeholder={list.decorators.find(({ id }) => id === panel.id)}
                abilities={abilities}
                actions={rowActions}
                autoFocus={panel.interacted}
                onClose={panel.close}
              />
            ) : null}
          </AnimatePresence>
        </RevealItem>
      </Reveal>

      {abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          onClear={list.clearSelection}
        >
          <RemoveDecoratorsAction
            decorators={list.selected}
            onRequest={actions.remove}
          />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
