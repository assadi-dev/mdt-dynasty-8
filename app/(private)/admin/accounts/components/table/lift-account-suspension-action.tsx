"use client"

import { CirclePlayIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Lever la suspension » : ouvre la confirmation de la page Employés.
export function LiftAccountSuspensionAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={CirclePlayIcon}
      label={ACCOUNT.rowAction.lift}
      onClick={() => onRequest(account)}
    />
  )
}
