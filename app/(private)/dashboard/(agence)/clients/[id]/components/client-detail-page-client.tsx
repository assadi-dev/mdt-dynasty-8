"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Pagination } from "@/components/shared/pagination/pagination"
import { CLIENT } from "@/constants/client"
import { NotFound } from "@/core/http/http-errors"
import { APP_PAGES } from "@/core/page-and-routes"
import { useModalController } from "@/hooks/use-modal-controller"
import { usePageHeader } from "@/components/shared/DashboardLayout/hooks/use-page-header"
import { toFullName } from "@/lib/full-name"

import { useFetchClient } from "../../hooks/use-fetch-client"
import { ClientFormModal } from "../../components/modal/client-form-modal"
import { DeleteClientsModal } from "../../components/modal/delete-clients-modal"
import {
  CONTRACT_PAGE_SIZES,
  useClientContractsList,
} from "../hooks/use-client-contracts-list"
import {
  DOCUMENT_PAGE_SIZES,
  useClientDocumentsList,
} from "../hooks/use-client-documents-list"
import { ClientProfileCard } from "./card/client-profile-card"
import { ClientDetailTabs } from "./client-detail-tabs"
import { ClientDetailSkeleton, ClientNotFound } from "./client-detail-states"

// La fiche d'un client (maquette « BO Client Détail V4 - Bento ») : la carte profil à gauche, les
// onglets (contrats, documents) à droite, la pagination de l'onglet ouvert dessous. « Modifier »
// et « Supprimer » ouvrent leurs fenêtres par le `ModalProvider` ; supprimer ramène à la liste.
// Le nom du client devient le titre de la topbar (`usePageHeader`) une fois chargé.
export function ClientDetailPageClient({
  id,
  canUpdate,
  canDelete,
  canUpdateDocuments,
  canReadContracts,
  canReadPropertyTypes,
}: {
  id: string
  canUpdate: boolean
  canDelete: boolean
  canUpdateDocuments: boolean
  canReadContracts: boolean
  canReadPropertyTypes: boolean
}) {
  const router = useRouter()
  const modal = useModalController()
  const {
    data: client,
    isPending,
    isError,
    error,
    refetch,
  } = useFetchClient(id)
  const list = useClientContractsList(id, {
    canReadContracts,
    canReadPropertyTypes,
  })
  const documents = useClientDocumentsList(id)
  // Le client vient d'être supprimé : la page attend le changement de route sans recharger une
  // fiche qui n'existe plus (ce serait un « introuvable » qui clignote).
  const [isRemoved, setRemoved] = useState(false)

  usePageHeader(
    client
      ? {
          title: toFullName(client),
          subtitle: CLIENT.detail.subtitle,
          parentHref: APP_PAGES.clients.path,
        }
      : null
  )

  if (isPending || isRemoved) return <ClientDetailSkeleton />
  if (isError) {
    return error instanceof NotFound ? (
      <ClientNotFound />
    ) : (
      <ListError onRetry={() => refetch()} />
    )
  }

  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
  const openEdit = () =>
    modal.open({
      components: <ClientFormModal client={client} />,
      size: "lg",
      disablePointerDismissal: true,
    })

  // `alertdialog` : une confirmation qui interrompt l'utilisateur.
  const openDelete = () =>
    modal.open({
      components: (
        <DeleteClientsModal
          clients={[client]}
          onDeleted={() => {
            setRemoved(true)
            router.push(APP_PAGES.clients.path)
          }}
        />
      ),
      size: "md",
      role: "alertdialog",
    })

  // La pagination est celle de l'onglet ouvert : les contrats ou les documents.
  const pager = list.isContractsView ? list : documents
  const showPagination = !pager.isPending && !pager.isError && pager.total > 0

  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ClientProfileCard
          client={client}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onEdit={openEdit}
          onDelete={openDelete}
        />
        <ClientDetailTabs
          clientId={id}
          list={list}
          documents={documents}
          canUpdateDocuments={canUpdateDocuments}
        />
      </div>

      {showPagination ? (
        <Pagination
          page={pager.page}
          pageCount={pager.pageCount}
          pageSize={pager.pageSize}
          pageSizeOptions={
            list.isContractsView ? CONTRACT_PAGE_SIZES : DOCUMENT_PAGE_SIZES
          }
          onPageChange={pager.setPage}
          onPageSizeChange={pager.setPageSize}
        />
      ) : null}
    </div>
  )
}
