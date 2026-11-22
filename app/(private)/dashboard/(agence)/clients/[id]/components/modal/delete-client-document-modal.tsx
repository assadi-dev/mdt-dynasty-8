"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"

import { useClientDocumentMutation } from "../../hooks/use-client-document-mutation"

// Contenu de la confirmation de suppression d'un document, à ouvrir avec `role: "alertdialog"`. Le toast part de
// la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte. `onCancel` : l'aperçu d'où l'on
// vient se rouvre (sans lui, « Annuler » ferme la fenêtre).
export function DeleteClientDocumentModal({
  clientId,
  document,
  onCancel,
}: {
  clientId: string
  document: ClientDocument
  onCancel?: () => void
}) {
  const { remove } = useClientDocumentMutation()

  return (
    <ConfirmModalContent
      tone="destructive"
      title={CLIENT_DOCUMENT.dialog.deleteTitle}
      description={CLIENT_DOCUMENT.dialog.deleteDescription}
      confirmLabel={CLIENT_DOCUMENT.button.delete}
      pendingLabel={CLIENT_DOCUMENT.button.deleting}
      closeOnCancel={onCancel === undefined}
      onCancel={async () => onCancel?.()}
      onConfirm={() => remove.mutateAsync({ clientId, id: document.id })}
    >
      <div className="flex flex-col gap-0.5 rounded-md border border-foreground/12 bg-card px-3.5 py-3">
        <span className="truncate text-sm font-semibold text-foreground">
          {document.title}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {document.originalName}
        </span>
      </div>
    </ConfirmModalContent>
  )
}
