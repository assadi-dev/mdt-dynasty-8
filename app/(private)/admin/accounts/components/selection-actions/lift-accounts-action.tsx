"use client"

import { CirclePlayIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action groupée « Lever la suspension » : la confirmation de la page Employés. La page ne la montre
// que s'il y a un compte suspendu parmi les cochés, et ne lui passe que ceux-là.
export function LiftAccountsAction({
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
      <CirclePlayIcon />
      {ACCOUNT.button.liftMany}
    </ActionBarItem>
  )
}
