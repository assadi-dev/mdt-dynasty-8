"use client"

import { CirclePauseIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Suspendre » : ouvre la fenêtre de la page Employés (début, fin, motif).
export function SuspendAccountAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={CirclePauseIcon}
      label={ACCOUNT.rowAction.suspend}
      onClick={() => onRequest(account)}
    />
  )
}
