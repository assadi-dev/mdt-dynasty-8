"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action groupée « Supprimer », toujours la dernière de la barre : la confirmation de suppression de
// la page Employés (chaque compte part avec sa fiche, archivée).
export function RemoveAccountsAction({
  accounts,
  onRequest,
}: {
  accounts: Account[]
  onRequest: (accounts: Account[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(accounts)
      }}
    >
      <Trash2Icon />
      {ACCOUNT.button.deleteMany}
    </ActionBarItem>
  )
}
