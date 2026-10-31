"use client"

import { AnimatePresence } from "motion/react"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { DECORATOR } from "@/constants/decorator"

import { useDecoratorPanel } from "../hooks/use-decorator-panel"
import { useDecoratorsTable } from "../hooks/use-decorators-table"
import { DecoratorDetailPanel } from "./detail/decorator-detail-panel"
import { createDecoratorColumns } from "./table/decorator-columns"
import { DecoratorsEmpty } from "./table/decorators-empty"

// La page Décorateurs (maquette `decorateurs.html`, `maquette/decisions/bo-decorateurs.md`) : le tableau
// partagé et, à sa droite, le panneau de détail (`?decorator=<id>` dans l'URL), ouvert par l'avatar et le nom
// d'une ligne. Recherche, tri, page et colonnes affichées passent par `useDecoratorsTable`. Étape 1 : les
// données sont fictives (`services/decorators.api.ts`) ; l'ajout, la modification, la photo et la
// suppression (bouton « Ajouter un décorateur », menu « ⋮ », pied du panneau, sélection) viendront avec
// leurs fenêtres.
export function DecoratorsPageClient() {
  const list = useDecoratorsTable()
  const panel = useDecoratorPanel()

  const columns = useMemo(
    () =>
      // Désactivé en vue mobile : les lignes ne s'ouvrent pas.
      createDecoratorColumns({
        onOpen: panel.enabled ? panel.open : undefined,
      }),
    [panel.enabled, panel.open]
  )

  return (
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
              autoFocus={panel.interacted}
              onClose={panel.close}
            />
          ) : null}
        </AnimatePresence>
      </RevealItem>
    </Reveal>
  )
}
