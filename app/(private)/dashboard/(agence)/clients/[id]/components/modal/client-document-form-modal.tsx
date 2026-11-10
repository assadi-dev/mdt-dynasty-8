"use client"

import { FileUpIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import { useModalController } from "@/hooks/use-modal-controller"

import { ClientDocumentForm } from "../form/client-document-form"

// Contenu de la fenêtre d'ajout d'un document, en deux étapes (le fichier, puis son titre et sa description), à
// passer à `useModalController().open()` en `lg` et avec `disablePointerDismissal` : un clic à côté ne la ferme
// pas, un faux clic ne doit pas vider la saisie (la croix et Échap la ferment). La fenêtre démonte son contenu
// fermée : le formulaire repart d'une zone de dépôt vide à chaque ouverture. Elle se ferme à la réussite, jamais
// sur un échec : le fichier et la saisie restent.
export function ClientDocumentFormModal({ clientId }: { clientId: string }) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={FileUpIcon}
          title={CLIENT_DOCUMENT.form.title}
          description={CLIENT_DOCUMENT.form.description}
        />
      }
    >
      <ClientDocumentForm clientId={clientId} onSuccess={close} />
    </CustomFormModalContent>
  )
}
