"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Modifier » : ouvre la fenêtre « Modifier la fiche » de la page Employés, sur la
// fiche du compte.
export function EditAccountAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={ACCOUNT.rowAction.edit}
      onClick={() => onRequest(account)}
    />
  )
}
