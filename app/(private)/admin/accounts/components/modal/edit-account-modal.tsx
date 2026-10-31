"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Spinner } from "@/components/ui/spinner"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"

import { EditEmployeeModal } from "@/app/(private)/dashboard/(entreprise)/employees/components/modal/edit-employee-modal"
import { useFetchEmployee } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-fetch-employee"

// Contenu de la fenêtre « Modifier » d'un compte, à passer à `useModalController().open()` : **la
// fenêtre « Modifier la fiche » de la page Employés**, sur la fiche qui porte le compte (mêmes champs,
// grade compris si `canChangeRole`, mêmes règles, mêmes toasts). La ligne d'un compte ne porte pas la
// fiche entière (ni genre, ni téléphone, ni IBAN) : elle se lit d'abord (`GET /employee/[id]`, la clé
// `EMPLOYEES.detail` que « Modifier » invalide), avec un indicateur en attendant et « Réessayer » si
// la lecture échoue.
export function EditAccountModal({
  account,
  canChangeRole,
}: {
  account: Account
  canChangeRole: boolean
}) {
  const {
    data: employee,
    isError,
    refetch,
  } = useFetchEmployee(account.employeeId)

  if (employee) {
    return (
      <EditEmployeeModal employee={employee} canChangeRole={canChangeRole} />
    )
  }
  if (isError) return <ListError onRetry={() => refetch()} />
  return (
    <div className="flex justify-center py-14 text-lux-gold">
      <Spinner aria-label={ACCOUNT.edit.loading} />
    </div>
  )
}
