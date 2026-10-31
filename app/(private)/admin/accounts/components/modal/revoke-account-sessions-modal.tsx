"use client"

import { LogOutIcon } from "lucide-react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useAccountMutation } from "../../hooks/use-account-mutation"

// Au-delà, la liste des comptes se résume en « + N autres ».
const LISTED_ACCOUNTS = 5

// Contenu de la confirmation « Déconnecter tous les appareils », à passer à
// `useModalController().open()`. Pour un compte (action de ligne) comme pour plusieurs (sélection) :
// elle reçoit une liste. Un compte passe par `revokeSessions`, plusieurs par `revokeSessionsMany`
// (deux routes). Toutes leurs sessions sont fermées ; leurs mots de passe ne changent pas. `onDone`
// vide la sélection. Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre
// reste alors ouverte.
export function RevokeAccountSessionsModal({
  accounts,
  onDone,
}: {
  accounts: Account[]
  onDone?: () => void
}) {
  const { revokeSessions, revokeSessionsMany } = useAccountMutation()
  const many = accounts.length > 1
  const listed = accounts.slice(0, LISTED_ACCOUNTS)
  const hidden = accounts.length - listed.length

  async function confirm() {
    if (many) {
      await revokeSessionsMany.mutateAsync(
        accounts.map((account) => account.employeeId)
      )
    } else {
      await revokeSessions.mutateAsync(accounts[0].employeeId)
    }
    onDone?.()
  }

  return (
    <ConfirmModalContent
      icon={LogOutIcon}
      title={
        many
          ? `${ACCOUNT.revokeSessions.titleMany} ${accounts.length} ${ACCOUNT.revokeSessions.titleManySuffix}`
          : ACCOUNT.revokeSessions.title
      }
      description={
        many
          ? ACCOUNT.revokeSessions.descriptionMany
          : ACCOUNT.revokeSessions.description
      }
      confirmLabel={ACCOUNT.button.confirmRevokeSessions}
      pendingLabel={ACCOUNT.button.revokingSessions}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((account) => (
          <li key={account.id}>
            {toFullName(account)} · {account.email}
          </li>
        ))}
        {hidden > 0 ? <li className="text-lux-text-dim">+ {hidden}</li> : null}
      </ul>
    </ConfirmModalContent>
  )
}
