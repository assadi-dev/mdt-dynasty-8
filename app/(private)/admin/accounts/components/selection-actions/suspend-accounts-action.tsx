"use client"

import { CirclePauseIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action groupée « Suspendre » : elle demande la fenêtre de suspension de la page Employés
// (`preventDefault` garde la barre et la sélection). La page ne la montre que s'il y a un compte actif
// parmi les cochés, et ne lui passe que ceux-là.
export function SuspendAccountsAction({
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
      <CirclePauseIcon />
      {ACCOUNT.button.suspendMany}
    </ActionBarItem>
  )
}
