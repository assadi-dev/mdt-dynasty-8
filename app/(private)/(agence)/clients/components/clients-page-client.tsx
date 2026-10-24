"use client"

import { useState } from "react"

import { Pagination } from "@/components/shared/pagination/pagination"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import type { Client } from "@/features/clients/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { useSelection } from "@/hooks/use-selection"

import { CLIENT_PAGE_SIZES, useClientsList } from "../hooks/use-clients-list"
import type { ClientAbilities } from "../types/client"
import { ClientCard } from "./card/client-card"
import { ClientCardGrid } from "./card/client-card-grid"
import { ClientsEmpty } from "./card/clients-empty"
import { ClientsToolbar } from "./clients-toolbar"
import { ClientFormModal } from "./modal/client-form-modal"
import { DeclareDeathModal } from "./modal/declare-death-modal"
import { DeleteClientsModal } from "./modal/delete-clients-modal"
import { DeclareDeathClientsAction } from "./selection-actions/declare-death-clients-action"
import { RemoveClientsAction } from "./selection-actions/remove-clients-action"

// La page Clients (maquette « BO Clients V4 - Cards »). Elle assemble l'état de la liste (URL +
// requête), le mode sélection et les deux fenêtres (ajout, confirmation de suppression), qu'elle
// ouvre par le `ModalProvider` de l'application. Le composant `page.tsx` reste un Server
// Component : il ne fait que calculer `abilities`.
// Modifier ou supprimer un seul client se fait depuis sa fiche (la carte y mène).
export function ClientsPageClient({
  abilities,
}: {
  abilities: ClientAbilities
}) {
  const list = useClientsList()
  const selection = useSelection(list.clients)

  const modal = useModalController()

  const [selecting, setSelecting] = useState(false)

  // Changer de page, de taille de page, de recherche ou de filtre vide la sélection : elle ne porte que sur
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
  const changeIsDead = (isDead: boolean | null) => {
    selection.clear()
    list.setIsDead(isDead)
  }
  const resetFilters = () => {
    selection.clear()
    list.resetFilters()
  }
  const toggleSelecting = () => {
    selection.clear()
    setSelecting((previous) => !previous)
  }
  const endSelection = () => {
    selection.clear()
    setSelecting(false)
  }

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
  const openCreate = () =>
    modal.open({
      components: <ClientFormModal />,
      size: "lg",
      disablePointerDismissal: true,
    })

  // `alertdialog` : une confirmation qui interrompt l'utilisateur.
  const requestDelete = (clients: Client[]) =>
    modal.open({
      components: (
        <DeleteClientsModal clients={clients} onDeleted={endSelection} />
      ),
      size: "md",
      role: "alertdialog",
    })

  // Une fenêtre simple (un interrupteur) : ni confirmation qui interrompt, ni saisie à protéger.
  const requestDeath = (clients: Client[]) =>
    modal.open({
      components: <DeclareDeathModal clients={clients} onDone={endSelection} />,
      size: "md",
    })

  // Sélectionner sert à supprimer ou à déclarer un décès (modifier).
  const canSelect = abilities.canDelete || abilities.canUpdate

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <ClientsToolbar
            search={list.search}
            onSearchChange={changeSearch}
            isDead={list.isDead}
            onIsDeadChange={changeIsDead}
            selecting={selecting}
            onToggleSelecting={toggleSelecting}
            allSelected={selection.allSelected}
            onToggleSelectAll={
              selection.allSelected ? selection.clear : selection.selectAll
            }
            canSelect={canSelect}
            canCreate={abilities.canCreate}
            onCreate={openCreate}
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
                isFiltered={list.isFiltered}
                onReset={resetFilters}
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

      {canSelect && selecting ? (
        <SelectionActionBar
          selectedCount={selection.selected.length}
          onClear={selection.clear}
        >
          {abilities.canUpdate ? (
            <DeclareDeathClientsAction
              clients={selection.selected}
              onRequest={requestDeath}
            />
          ) : null}
          {abilities.canDelete ? (
            <RemoveClientsAction
              clients={selection.selected}
              onRequest={requestDelete}
            />
          ) : null}
        </SelectionActionBar>
      ) : null}
    </>
  )
}
