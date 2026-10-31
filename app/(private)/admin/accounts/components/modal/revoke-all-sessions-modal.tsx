"use client"

import { LogOutIcon } from "lucide-react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { ACCOUNT } from "@/constants/account"

import { useAccountMutation } from "../../hooks/use-account-mutation"

// Contenu de la confirmation « Tout déconnecter », à ouvrir avec `role: "alertdialog"` : elle coupe
// d'un coup l'accès de toute l'équipe que l'on gère. La session de l'utilisateur reste ouverte. Le
// toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function RevokeAllSessionsModal() {
  const { revokeAllSessions } = useAccountMutation()

  return (
    <ConfirmModalContent
      tone="destructive"
      icon={LogOutIcon}
      title={ACCOUNT.revokeAll.title}
      description={ACCOUNT.revokeAll.description}
      confirmLabel={ACCOUNT.button.revokeAll}
      pendingLabel={ACCOUNT.button.revokingAll}
      onConfirm={() => revokeAllSessions.mutateAsync()}
    />
  )
}
