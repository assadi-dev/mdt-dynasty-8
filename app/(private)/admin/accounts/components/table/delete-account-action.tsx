"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Supprimer » : ouvre la confirmation de suppression de la page Employés (le compte
// part avec sa fiche, archivée). Toujours la dernière du menu.
export function DeleteAccountAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={ACCOUNT.rowAction.delete}
      destructive
      onClick={() => onRequest(account)}
    />
  )
}
