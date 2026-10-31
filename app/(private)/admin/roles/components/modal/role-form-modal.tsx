"use client"

import { ShieldPlusIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { RoleForm } from "../form/role-form"

// Contenu de la fenêtre de création d'un rôle, à passer à `useModalController().open()`. Avec
// `copyFrom` (« Dupliquer »), « Copier un rôle » est déjà choisi. `onCreated` reçoit le rôle créé :
// la page l'affiche aussitôt. Elle se ferme à la réussite, jamais sur un échec : la saisie reste.
export function RoleFormModal({
  roles,
  actorLevel,
  copyFrom,
  onCreated,
}: {
  roles: RoleListItem[]
  actorLevel: number
  copyFrom?: RoleListItem
  onCreated: (role: RoleListItem) => void
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={ShieldPlusIcon}
          title={
            copyFrom
              ? `${ROLE.form.duplicateTitle} « ${copyFrom.name} »`
              : ROLE.form.createTitle
          }
          description={
            copyFrom
              ? ROLE.form.duplicateDescription
              : ROLE.form.createDescription
          }
        />
      }
    >
      <RoleForm
        roles={roles}
        actorLevel={actorLevel}
        copyFrom={copyFrom}
        onSuccess={(role) => {
          close()
          onCreated(role)
        }}
        onCancel={close}
      />
    </CustomFormModalContent>
  )
}
