"use client"

import { AwardIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Attribuer un rôle » : ouvre la fenêtre « Attribuer un grade » de la page Employés.
export function ChangeAccountRoleAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={AwardIcon}
      label={ACCOUNT.rowAction.changeRole}
      onClick={() => onRequest(account)}
    />
  )
}
