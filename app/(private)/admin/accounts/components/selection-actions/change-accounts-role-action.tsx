"use client"

import { AwardIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action groupée « Attribuer un rôle » : la fenêtre « Attribuer un grade » de la page Employés, un
// même grade pour tous les comptes cochés.
export function ChangeAccountsRoleAction({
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
      <AwardIcon />
      {ACCOUNT.button.changeRoleMany}
    </ActionBarItem>
  )
}
