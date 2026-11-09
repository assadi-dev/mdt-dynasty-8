"use client"

import { FolderOpenIcon, SearchXIcon, UploadIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import type { useClientDocumentsList } from "../hooks/use-client-documents-list"
import { DocumentBento } from "./card/document-bento"
import { ClientDocumentFormModal } from "./modal/client-document-form-modal"
import {
  CLIENT_DOCUMENT_PREVIEW_SIZE,
  ClientDocumentPreviewModal,
} from "./modal/client-document-preview-modal"

type DocumentsList = ReturnType<typeof useClientDocumentsList>

// La vue Documents (maquette « BO Client Détail V4 - Documents ») : le titre avec le bouton or « Ajouter un
// fichier » (le seul de la fiche, réservé à qui peut modifier les documents), la recherche, puis la grille bento
// de cartes de fichier. « Ajouter » ouvre la fenêtre d'envoi ; une carte ouvre l'aperçu, où « Supprimer » n'est
// proposé qu'à qui le peut. Les fenêtres passent par le `ModalProvider`.
export function DocumentsPanel({
  clientId,
  list,
  canUpdateDocuments,
}: {
  clientId: string
  list: DocumentsList
  canUpdateDocuments: boolean
}) {
  const modal = useModalController()

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
  const openAdd = () =>
    modal.open({
      components: <ClientDocumentFormModal clientId={clientId} />,
      size: "lg",
      disablePointerDismissal: true,
    })

  const openPreview = (document: ClientDocument) =>
    modal.open({
      components: (
        <ClientDocumentPreviewModal
          clientId={clientId}
          document={document}
          canDelete={canUpdateDocuments}
        />
      ),
      size: CLIENT_DOCUMENT_PREVIEW_SIZE,
    })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-lux-cream">
          {CLIENT.detail.tabs.documents}
        </h2>
        {canUpdateDocuments ? (
          <Button
            type="button"
            onClick={openAdd}
            className="h-[34px] gap-2 rounded-[10px] px-3.5 text-[13px] font-semibold"
          >
            <UploadIcon className="size-[15px]" />
            {CLIENT_DOCUMENT.button.add}
          </Button>
        ) : null}
      </div>

      <SearchField
        value={list.search}
        onChange={list.setSearch}
        label={CLIENT_DOCUMENT.search.label}
        placeholder={CLIENT_DOCUMENT.search.placeholder}
      />

      <DocumentBento
        documents={list.documents}
        isPending={list.isPending}
        isRefetching={list.isRefetching}
        isError={list.isError}
        onRetry={() => list.refetch()}
        onOpen={openPreview}
        empty={
          list.isFiltered ? (
            <ListEmpty
              icon={SearchXIcon}
              title={CLIENT_DOCUMENT.empty.searchTitle}
              description={CLIENT_DOCUMENT.empty.searchDescription}
              actionLabel={CLIENT_DOCUMENT.search.reset}
              onAction={list.resetFilters}
            />
          ) : (
            <ListEmpty
              icon={FolderOpenIcon}
              title={CLIENT_DOCUMENT.empty.title}
              description={CLIENT_DOCUMENT.empty.description}
            />
          )
        }
      />
    </div>
  )
}
