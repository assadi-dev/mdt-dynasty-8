"use client"

import { UserPlusIcon } from "lucide-react"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ClientForm } from "../form/client-form"
import { toFullName, toInitials } from "../../services/clients.utils"

// Contenu de la fenêtre d'ajout (sans `client`) ou de modification d'un client, à passer à
// `useModalController().open()`. L'ajout porte une icône ; la modification, l'avatar du client :
// un client n'a pas de photo, ses initiales sont celles de sa carte (`toInitials`). La fenêtre
// démonte son contenu fermée : le formulaire repart de champs vides (ou du client) à chaque
// ouverture. Elle se ferme à la réussite, jamais sur un échec : la saisie reste.
export function ClientFormModal({ client }: { client?: Client }) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        client ? (
          <AvatarModalHeader
            fullName={toFullName(client)}
            initials={toInitials(client)}
            title={CLIENT.form.editTitle}
            description={CLIENT.form.editDescription}
          />
        ) : (
          <IconModalHeader
            icon={UserPlusIcon}
            title={CLIENT.form.createTitle}
            description={CLIENT.form.createDescription}
          />
        )
      }
    >
      <ClientForm client={client} onSuccess={close} onCancel={close} />
    </CustomFormModalContent>
  )
}
