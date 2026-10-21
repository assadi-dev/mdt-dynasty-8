"use client"

import { KeyRoundIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Changer le mot de passe » : ouvrira la fenêtre qui génère un mot de passe temporaire.
export function ChangeEmployeePasswordAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={KeyRoundIcon}
      label={EMPLOYEE.rowAction.changePassword}
      onClick={() => onRequest(employee)}
    />
  )
}
