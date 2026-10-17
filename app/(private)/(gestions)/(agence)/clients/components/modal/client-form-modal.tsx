"use client"

import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ClientForm } from "../form/client-form"

// Contenu de la fenêtre d'ajout (sans `client`) ou de modification d'un client, à passer à
// `useModalController().open()`. La fenêtre démonte son contenu fermée : le formulaire repart de
// champs vides (ou du client) à chaque ouverture. Elle se ferme à la réussite, jamais sur un
// échec : la saisie reste.
export function ClientFormModal({ client }: { client?: Client }) {
  const { close } = useModalController()

  return (
    <FormModalContent
      title={client ? CLIENT.form.editTitle : CLIENT.form.createTitle}
      description={
        client ? CLIENT.form.editDescription : CLIENT.form.createDescription
      }
    >
      <ClientForm client={client} onSuccess={close} onCancel={close} />
    </FormModalContent>
  )
}
