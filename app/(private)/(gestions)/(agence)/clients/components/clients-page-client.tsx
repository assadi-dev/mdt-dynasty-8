"use client"

import { useState } from "react"

import { Pagination } from "@/components/shared/pagination/pagination"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import type { Client } from "@/features/clients/dto/schema"
import { useSelection } from "@/hooks/use-selection"

import { useClientMutation } from "../hooks/use-client-mutation"
import { useClientsList, type ClientFilters } from "../hooks/use-clients-list"
import type {
  ClientAbilities,
  ClientDeleteTarget,
  ClientFormTarget,
} from "../types/client"
import { ClientCard } from "./card/client-card"
import { ClientCardGrid } from "./card/client-card-grid"
import { ClientsEmpty } from "./card/clients-empty"
import { ClientsToolbar } from "./clients-toolbar"
import { ClientFormDialog } from "./modal/client-form-dialog"
import { DeleteClientsDialog } from "./modal/delete-clients-dialog"
import { RemoveClientsAction } from "./selection-actions/remove-clients-action"

// La page Clients (BO V4, liste en cartes). Elle assemble l'état de la liste (URL + requête), la
// sélection multiple et les deux fenêtres (formulaire, confirmation de suppression). Le
// composant `page.tsx` reste un Server Component : il ne fait que calculer `abilities`.
export function ClientsPageClient({
  abilities,
}: {
  abilities: ClientAbilities
}) {
  const list = useClientsList()
  const selection = useSelection(list.clients)
  const {
    update: { mutate: updateClient },
  } = useClientMutation()

  const [formTarget, setFormTarget] = useState<ClientFormTarget>({
    open: false,
  })
  const [deleteTarget, setDeleteTarget] = useState<ClientDeleteTarget>({
    open: false,
    clients: [],
  })

  // Changer de page ou de filtre vide la sélection : elle ne porte que sur la page affichée.
  const changePage = (page: number) => {
    selection.clear()
    list.setPage(page)
  }
  const changeFilters = (patch: Partial<ClientFilters>) => {
    selection.clear()
    list.setFilters(patch)
  }
  const resetFilters = () => {
    selection.clear()
    list.resetFilters()
  }

  const requestDelete = (clients: Client[]) =>
    setDeleteTarget({ open: true, clients })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <ClientsToolbar
            filters={list.filters}
            onFiltersChange={changeFilters}
            onReset={resetFilters}
            hasFilters={list.hasFilters}
            total={list.isPending || list.isError ? null : list.total}
            canCreate={abilities.canCreate}
            onCreate={() => setFormTarget({ open: true })}
          />
        </RevealItem>

        <RevealItem className="flex flex-col gap-5">
          <ClientCardGrid
            clients={list.clients}
            isPending={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <ClientsEmpty
                isFiltered={list.hasFilters}
                onReset={resetFilters}
              />
            }
            renderCard={(client, index) => (
              <ClientCard
                key={client.id}
                client={client}
                index={index}
                abilities={abilities}
                selected={selection.isSelected(client.id)}
                selectionActive={selection.selected.length > 0}
                onToggleSelect={(target) => selection.toggle(target.id)}
                onEdit={(target) =>
                  setFormTarget({ open: true, client: target })
                }
                onToggleDead={(target) =>
                  updateClient({ id: target.id, isDead: !target.isDead })
                }
                onDelete={(target) => requestDelete([target])}
              />
            )}
          />
          {!list.isPending && !list.isError && list.total > 0 ? (
            <Pagination
              page={list.page}
              pageSize={list.pageSize}
              total={list.total}
              pageCount={list.pageCount}
              onPageChange={changePage}
            />
          ) : null}
        </RevealItem>
      </Reveal>

      {abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={selection.selected.length}
          onClear={selection.clear}
        >
          <RemoveClientsAction
            clients={selection.selected}
            onRequest={requestDelete}
          />
        </SelectionActionBar>
      ) : null}

      <ClientFormDialog
        target={formTarget}
        onOpenChange={(open) =>
          setFormTarget((previous) => ({ ...previous, open }))
        }
      />
      <DeleteClientsDialog
        target={deleteTarget}
        onOpenChange={(open) =>
          setDeleteTarget((previous) => ({ ...previous, open }))
        }
        onDeleted={selection.clear}
      />
    </>
  )
}
