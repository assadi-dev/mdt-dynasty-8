"use client"

import { LogOutIcon } from "lucide-react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useAccountMutation } from "../../hooks/use-account-mutation"

// Contenu de la confirmation « Déconnecter tous les appareils », à passer à
// `useModalController().open()`. Toutes les sessions du compte sont fermées ; son mot de passe ne
// change pas. Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste
// alors ouverte.
export function RevokeAccountSessionsModal({ account }: { account: Account }) {
  const { revokeSessions } = useAccountMutation()

  return (
    <ConfirmModalContent
      icon={LogOutIcon}
      title={ACCOUNT.revokeSessions.title}
      description={ACCOUNT.revokeSessions.description}
      confirmLabel={ACCOUNT.button.confirmRevokeSessions}
      pendingLabel={ACCOUNT.button.revokingSessions}
      onConfirm={() => revokeSessions.mutateAsync(account.employeeId)}
    >
      <p className="rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {toFullName(account)} · {account.email}
      </p>
    </ConfirmModalContent>
  )
}
