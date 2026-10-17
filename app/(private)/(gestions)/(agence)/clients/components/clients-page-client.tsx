"use client"

import { useState } from "react"

import { Pagination } from "@/components/shared/pagination/pagination"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import type { Client } from "@/features/clients/dto/schema"
import { useSelection } from "@/hooks/use-selection"

import { CLIENT_PAGE_SIZES, useClientsList } from "../hooks/use-clients-list"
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

// La page Clients (maquette « BO Clients V4 - Cards »). Elle assemble l'état de la liste (URL +
// requête), le mode sélection et les deux fenêtres (ajout, confirmation de suppression). Le
// composant `page.tsx` reste un Server Component : il ne fait que calculer `abilities`.
// Modifier ou supprimer un seul client se fait depuis sa fiche (la carte y mène).
export function ClientsPageClient({
  abilities,
}: {
  abilities: ClientAbilities
}) {
  const list = useClientsList()
  const selection = useSelection(list.clients)

  const [selecting, setSelecting] = useState(false)
  const [formTarget, setFormTarget] = useState<ClientFormTarget>({
    open: false,
  })
  const [deleteTarget, setDeleteTarget] = useState<ClientDeleteTarget>({
    open: false,
    clients: [],
  })

  // Changer de page, de taille de page ou de recherche vide la sélection : elle ne porte que sur
  // la page affichée.
  const changePage = (page: number) => {
    selection.clear()
    list.setPage(page)
  }
  const changePageSize = (pageSize: number) => {
    selection.clear()
    list.setPageSize(pageSize)
  }
  const changeSearch = (search: string) => {
    selection.clear()
    list.setSearch(search)
  }
  const resetSearch = () => {
    selection.clear()
    list.resetSearch()
  }
  const toggleSelecting = () => {
    selection.clear()
    setSelecting((previous) => !previous)
  }
  const endSelection = () => {
    selection.clear()
    setSelecting(false)
  }

  const requestDelete = (clients: Client[]) =>
    setDeleteTarget({ open: true, clients })

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <ClientsToolbar
            search={list.search}
            onSearchChange={changeSearch}
            selecting={selecting}
            onToggleSelecting={toggleSelecting}
            canSelect={abilities.canDelete}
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
                isSearching={list.isSearching}
                onReset={resetSearch}
              />
            }
            renderCard={(client, index) => (
              <ClientCard
                key={client.id}
                client={client}
                index={index}
                selecting={selecting}
                selected={selection.isSelected(client.id)}
                onToggleSelect={(target) => selection.toggle(target.id)}
              />
            )}
          />
          {!list.isPending && !list.isError && list.total > 0 ? (
            <Pagination
              page={list.page}
              pageCount={list.pageCount}
              pageSize={list.pageSize}
              pageSizeOptions={CLIENT_PAGE_SIZES}
              onPageChange={changePage}
              onPageSizeChange={changePageSize}
            />
          ) : null}
        </RevealItem>
      </Reveal>

      {abilities.canDelete && selecting ? (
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
        onDeleted={endSelection}
      />
    </>
  )
}
