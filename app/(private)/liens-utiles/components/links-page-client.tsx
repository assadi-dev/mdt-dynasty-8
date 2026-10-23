"use client"

import { useMemo, useState } from "react"

import { Pagination } from "@/components/shared/pagination/pagination"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import type { Link } from "@/features/links/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { useSelection } from "@/hooks/use-selection"

import { LINK_PAGE_SIZES, useLinksList } from "../hooks/use-links-list"
import { canManageLink, canSelectLink } from "../services/links.utils"
import type { LinkAbilities } from "../types/link"
import { LinkCard } from "./card/link-card"
import { LinkCardGrid } from "./card/link-card-grid"
import { LinksEmpty } from "./card/links-empty"
import { LinksToolbar } from "./links-toolbar"
import { DeleteLinksModal } from "./modal/delete-links-modal"
import { LinkFormModal } from "./modal/link-form-modal"
import { RemoveLinksAction } from "./selection-actions/remove-links-action"

// La page Liens utiles (maquette « BO Liens utiles V4 ») : la barre d'outils (recherche, type,
// sélection, ajout), puis les cartes, les liens publics de la direction d'abord. Elle assemble l'état
// de la liste (URL + requête), le mode sélection et les fenêtres (ajout et modification,
// confirmation de suppression), qu'elle ouvre par le `ModalProvider` de l'application. Le composant
// `page.tsx` reste un Server Component : il ne fait que calculer `abilities`.
// Un lien se modifie ou se supprime depuis le menu de sa carte. La sélection ne sert qu'à supprimer
// plusieurs liens à la fois : les liens personnels se cochent, ceux de l'agence seulement par leur
// auteur (`link:publish`) ou par un Admin (`canSelectLink`) ; les autres restent affichés, atténués.
export function LinksPageClient({ abilities }: { abilities: LinkAbilities }) {
  const list = useLinksList()
  const modal = useModalController()

  // La sélection ne porte que sur les liens de la page affichée que l'on peut supprimer ainsi : les
  // liens personnels, et parmi ceux de l'agence les siens (ou tous, pour un Admin).
  const selectableLinks = useMemo(
    () => list.links.filter((link) => canSelectLink(link, abilities)),
    [list.links, abilities]
  )
  const selection = useSelection(selectableLinks)
  const [selecting, setSelecting] = useState(false)

  // Changer de page, de taille de page, de recherche ou de filtre vide la sélection : elle ne porte
  // que sur la page affichée.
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
  const changeIsPublic = (isPublic: boolean | null) => {
    selection.clear()
    list.setIsPublic(isPublic)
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
  const openForm = (link?: Link) =>
    modal.open({
      components: (
        <LinkFormModal link={link} canPublish={abilities.canPublish} />
      ),
      size: "lg",
      disablePointerDismissal: true,
    })

  // `alertdialog` : une confirmation qui interrompt l'utilisateur. `onDeleted` n'est utile qu'à la
  // sélection : un lien supprimé depuis son menu n'en laisse aucune.
  const requestDelete = (links: Link[], onDeleted?: () => void) =>
    modal.open({
      components: <DeleteLinksModal links={links} onDeleted={onDeleted} />,
      size: "md",
      role: "alertdialog",
    })

  // Sélectionner sert à supprimer ses liens : sans `link:delete`, le bouton n'existe pas.
  const canSelect = abilities.canDelete

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <LinksToolbar
            search={list.search}
            onSearchChange={changeSearch}
            isPublic={list.isPublic}
            onIsPublicChange={changeIsPublic}
            total={list.isPending || list.isError ? null : list.total}
            selecting={selecting}
            onToggleSelecting={toggleSelecting}
            allSelected={selection.allSelected}
            hasSelectable={selectableLinks.length > 0}
            onToggleSelectAll={
              selection.allSelected ? selection.clear : selection.selectAll
            }
            canSelect={canSelect}
            canCreate={abilities.canCreate}
            onCreate={() => openForm()}
          />
        </RevealItem>

        <RevealItem className="flex flex-col gap-5">
          <LinkCardGrid
            links={list.links}
            isPending={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <LinksEmpty isFiltered={list.isFiltered} onReset={resetFilters} />
            }
            renderCard={(link, index) => (
              <LinkCard
                key={link.id}
                link={link}
                index={index}
                onEdit={
                  canManageLink(link, abilities, "update")
                    ? openForm
                    : undefined
                }
                onDelete={
                  canManageLink(link, abilities, "delete")
                    ? (target) => requestDelete([target])
                    : undefined
                }
                selection={
                  selecting
                    ? {
                        selectable: canSelectLink(link, abilities),
                        selected: selection.isSelected(link.id),
                        onToggle: (target) => selection.toggle(target.id),
                      }
                    : undefined
                }
              />
            )}
          />
          {!list.isPending && !list.isError && list.pageCount > 1 ? (
            <Pagination
              page={list.page}
              pageCount={list.pageCount}
              pageSize={list.pageSize}
              pageSizeOptions={LINK_PAGE_SIZES}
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
          <RemoveLinksAction
            links={selection.selected}
            onRequest={(links) => requestDelete(links, endSelection)}
          />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
