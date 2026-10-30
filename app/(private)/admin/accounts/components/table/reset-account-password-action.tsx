"use client"

import { KeyRoundIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Réinitialiser le mot de passe » : ouvre la confirmation, puis le mot de passe généré.
export function ResetAccountPasswordAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={KeyRoundIcon}
      label={ACCOUNT.rowAction.resetPassword}
      onClick={() => onRequest(account)}
    />
  )
}
