"use client"

import { LogOutIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action groupée « Déconnecter » : la confirmation de déconnexion (toutes les sessions des comptes
// cochés, sur tous leurs appareils). `preventDefault` garde la barre et la sélection.
export function RevokeAccountsSessionsAction({
  accounts,
  onRequest,
}: {
  accounts: Account[]
  onRequest: (accounts: Account[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(accounts)
      }}
    >
      <LogOutIcon />
      {ACCOUNT.button.revokeSessionsMany}
    </ActionBarItem>
  )
}
