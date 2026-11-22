"use client"

import { ExternalLinkIcon, FileTextIcon, ImageIcon } from "lucide-react"
import dynamic from "next/dynamic"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import { MODAL } from "@/constants/modal"
import type { ClientDocument } from "@/features/client-documents/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { toContractDate } from "../../services/client-contracts.utils"
import {
  isImageDocument,
  isPdfDocument,
  toDocumentFileUrl,
  toDocumentSize,
} from "../../services/client-documents.utils"
import { DocumentImage } from "../viewer/document-image"
import { DeleteClientDocumentModal } from "./delete-client-document-modal"

// Le lecteur PDF embarque PDF.js, qui n'existe que dans le navigateur (et pèse lourd) : il n'est importé qu'à
// l'ouverture d'un PDF, sans rendu serveur.
const PdfViewer = dynamic(
  () => import("../viewer/pdf-viewer").then((module) => module.PdfViewer),
  { ssr: false }
)

// Les réglages d'ouverture de l'aperçu (`useModalController().open`) : une fenêtre large, le fichier est le
// contenu — plus large encore pour un PDF, dont la page se lit mal dans 512 px.
export const previewModalOptions = (
  document: Pick<ClientDocument, "mimetype">
) =>
  ({
    size: "lg",
    contentClassName: isPdfDocument(document) ? "sm:max-w-3xl" : undefined,
  }) as const

// Le fichier du document : une image s'affiche en entier (un clic l'agrandit dans la visionneuse), un PDF dans le
// lecteur de la page (zoom, pages à la suite), tout autre format dit que l'aperçu n'est pas disponible (le bouton
// « Ouvrir » reste). Le fichier vient de la route des médias, qui exige une session.
function DocumentFile({ document }: { document: ClientDocument }) {
  const url = toDocumentFileUrl(document.key)

  if (isImageDocument(document)) {
    return (
      <DocumentImage
        src={url}
        alt={CLIENT_DOCUMENT.preview.imageAlt(document.title)}
        label={CLIENT_DOCUMENT.preview.zoomImage(document.title)}
      />
    )
  }
  if (isPdfDocument(document)) {
    return <PdfViewer url={url} title={document.title} />
  }
  return (
    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
      {CLIENT_DOCUMENT.preview.unavailable}
    </p>
  )
}

// Contenu de la fenêtre d'aperçu d'un document : son titre, le nom du fichier, sa taille et sa date d'envoi, la
// description s'il y en a une, puis le fichier. « Ouvrir dans un onglet » le lit en grand ; « Supprimer »
// (réservé à qui peut modifier les documents, `canDelete`) demande confirmation dans la même fenêtre, et
// « Annuler » ramène à l'aperçu. Elle se ferme avec la croix, Échap ou un clic à côté.
export function ClientDocumentPreviewModal({
  clientId,
  document,
  canDelete,
}: {
  clientId: string
  document: ClientDocument
  canDelete: boolean
}) {
  const modal = useModalController()
  const Icon = isImageDocument(document) ? ImageIcon : FileTextIcon

  function reopen() {
    modal.open({
      components: (
        <ClientDocumentPreviewModal
          clientId={clientId}
          document={document}
          canDelete={canDelete}
        />
      ),
      ...previewModalOptions(document),
    })
  }

  // `alertdialog` : une confirmation qui interrompt l'utilisateur.
  function openDelete() {
    modal.open({
      components: (
        <DeleteClientDocumentModal
          clientId={clientId}
          document={document}
          onCancel={reopen}
        />
      ),
      size: "md",
      role: "alertdialog",
    })
  }

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={Icon}
          title={document.title}
          description={`${document.originalName} · ${toDocumentSize(document.size)} · ${CLIENT_DOCUMENT.card.uploadedAt(toContractDate(document.createdAt))}`}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {document.description ? (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold text-fg-2">
              {CLIENT_DOCUMENT.preview.description}
            </h3>
            <p className="text-sm whitespace-pre-line text-foreground">
              {document.description}
            </p>
          </div>
        ) : null}

        <div className="min-w-0 overflow-hidden rounded-md border border-foreground/12 bg-background">
          <DocumentFile document={document} />
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {canDelete ? (
            <Button
              type="button"
              onClick={openDelete}
              className="h-10 rounded-md border-transparent bg-danger px-5 font-semibold text-danger-foreground hover:bg-danger/90 sm:mr-auto"
            >
              {CLIENT_DOCUMENT.button.delete}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={modal.close}
            className="h-10 rounded-md px-5"
          >
            {MODAL.button.close}
          </Button>
          <a
            href={toDocumentFileUrl(document.key)}
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-10 gap-2 rounded-md px-5"
            )}
          >
            <ExternalLinkIcon />
            {CLIENT_DOCUMENT.button.open}
          </a>
        </div>
      </div>
    </CustomFormModalContent>
  )
}
