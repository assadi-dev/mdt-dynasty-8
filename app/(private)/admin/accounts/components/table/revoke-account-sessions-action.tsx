"use client"

import { LogOutIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

// Action de ligne « Déconnecter tous les appareils » : ouvre la confirmation.
export function RevokeAccountSessionsAction({
  account,
  onRequest,
}: {
  account: Account
  onRequest: (account: Account) => void
}) {
  return (
    <DataTableAction
      icon={LogOutIcon}
      label={ACCOUNT.rowAction.revokeSessions}
      onClick={() => onRequest(account)}
    />
  )
}
